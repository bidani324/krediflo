/**
 * @fileoverview User authentication routes for the Krediflo API server.
 *
 * Security model:
 *   - Passwords are hashed with bcrypt (cost factor `BCRYPT_ROUNDS`, max 128 chars).
 *   - Sessions are regenerated on register/login/OTP login to prevent fixation.
 *   - Cookies are cleared with matching attributes on logout.
 *   - Dummy bcrypt comparison mitigates timing-based account enumeration.
 *   - Deactivated users (`isActive = false`) are rejected on login, `/me`, and `/session`.
 *   - PAN numbers are optional at signup (deferred until loan application + consent)
 *     and always masked before being returned to the client.
 *   - `GET /api/auth/session` always returns HTTP 200 `{ user, admin }` so public
 *     pages can hydrate auth state without logging spurious 401 console errors.
 *   - OTP endpoints use salted HMAC-SHA256 challenges stored in `otp_challenges`
 *     and plug into whichever SMS/Email webhook is configured in Admin → Development.
 */

import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { adminsTable, usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { BCRYPT_ROUNDS } from "../config/constants";
import {
  DUMMY_BCRYPT_HASH,
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_CLEAR_OPTIONS,
  regenerateSession,
  saveSession,
  destroyAndClearSession,
  revokeUserSessions,
} from "../lib/session";
import {
  createAndDispatchOtp,
  isOtpGatewayConfigured,
  recordConsent,
  verifyAndConsumeOtp,
  CURRENT_POLICY_VERSION,
} from "../lib/otp";
import { logger } from "../lib/logger";

const router = Router();

const panSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format");

const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  pan: z.union([panSchema, z.literal(""), z.null()]).optional(),
  address: z.string().trim().max(500).optional(),
  password: z.string().min(8).max(128),
  termsAccepted: z.boolean().optional(),
  notificationsConsent: z.boolean().optional(),
  policyVersion: z.string().trim().max(40).optional(),
});

const loginSchema = z.object({
  mobile: z.string().min(1).max(20),
  password: z.string().min(1).max(128),
});

const otpRequestSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  email: z.string().trim().email().max(150).optional(),
  channel: z.enum(["sms", "email", "whatsapp"]).default("sms"),
  purpose: z.enum(["login", "register", "forgot_password", "bureau_consent"]).default("login"),
});

const otpVerifySchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  code: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  purpose: z.enum(["login", "register", "forgot_password", "bureau_consent"]).default("login"),
});

const resetPasswordSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  code: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  newPassword: z.string().min(8).max(128),
});

function maskPan(pan: string | null | undefined): string {
  if (!pan) return "";
  return pan.slice(0, 5).replace(/./g, "X") + pan.slice(5);
}

function formatUserResponse(user: {
  id: number;
  firstName: string;
  lastName: string;
  mobile: string;
  pan: string | null;
  address: string | null;
  createdAt: Date;
}) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    mobile: user.mobile,
    pan: maskPan(user.pan),
    hasPan: Boolean(user.pan),
    address: user.address,
    createdAt: user.createdAt,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

/**
 * Quiet session hydration endpoint — always returns HTTP 200 so public pages
 * do not emit 401 console errors on initial load. Strict endpoints `/me` and
 * `/admin/auth/me` continue to return 401 when unauthenticated.
 */
router.get("/session", async (req, res) => {
  let user = null;
  let admin = null;

  try {
    if (req.session.userId) {
      const [row] = await db
        .select({
          id: usersTable.id,
          firstName: usersTable.firstName,
          lastName: usersTable.lastName,
          mobile: usersTable.mobile,
          pan: usersTable.pan,
          address: usersTable.address,
          isActive: usersTable.isActive,
          createdAt: usersTable.createdAt,
        })
        .from(usersTable)
        .where(eq(usersTable.id, req.session.userId))
        .limit(1);
      if (row && row.isActive) {
        user = formatUserResponse(row);
      }
    }

    if (req.session.adminId) {
      const [row] = await db
        .select({
          id: adminsTable.id,
          name: adminsTable.name,
          email: adminsTable.email,
        })
        .from(adminsTable)
        .where(eq(adminsTable.id, req.session.adminId))
        .limit(1);
      if (row) admin = row;
    }
  } catch (err) {
    logger.warn({ err }, "Could not hydrate session from DB");
  }

  res.json({ user, admin });
});

router.get("/otp/status", async (_req, res) => {
  try {
    const [smsConfigured, emailConfigured] = await Promise.all([
      isOtpGatewayConfigured("sms"),
      isOtpGatewayConfigured("email"),
    ]);
    res.json({ smsConfigured, emailConfigured });
  } catch {
    res.json({ smsConfigured: false, emailConfigured: false });
  }
});

router.post("/otp/request", async (req, res) => {
  const parsed = otpRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }
  const { mobile, email, channel, purpose } = parsed.data;
  const result = await createAndDispatchOtp({ mobile, email, channel, purpose, req });
  if ("error" in result) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json(result);
});

router.post("/otp/verify", async (req, res) => {
  const parsed = otpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }
  const { mobile, code, purpose } = parsed.data;
  const verified = await verifyAndConsumeOtp({ mobile, purpose, code });
  if (!verified.ok) {
    res.status(401).json({ error: verified.error });
    return;
  }

  if (purpose === "login") {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.mobile, mobile))
      .limit(1);
    if (!user || !user.isActive) {
      res.status(404).json({ error: "No active account found for this mobile number. Please create an account." });
      return;
    }
    try {
      await regenerateSession(req);
      req.session.userId = user.id;
      req.session.adminId = undefined;
      await saveSession(req);
    } catch {
      res.status(500).json({ error: "Session save failed" });
      return;
    }
    res.json({ ok: true, user: formatUserResponse(user) });
    return;
  }

  res.json({ ok: true, verified: true });
});

router.post("/forgot-password", async (req, res) => {
  const schema = z.object({
    mobile: z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
    channel: z.enum(["sms", "email"]).default("sms"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid mobile number" });
    return;
  }

  const configured = await isOtpGatewayConfigured(parsed.data.channel);
  if (!configured) {
    res.status(503).json({
      error:
        "Self-service password reset requires an OTP/Email gateway configured in Admin → Development. Please contact support@krediflo.com to reset your password.",
    });
    return;
  }

  // Always return a generic success message if account doesn't exist to prevent enumeration
  const [user] = await db
    .select({ id: usersTable.id, isActive: usersTable.isActive })
    .from(usersTable)
    .where(eq(usersTable.mobile, parsed.data.mobile))
    .limit(1);

  if (user && user.isActive) {
    const result = await createAndDispatchOtp({
      mobile: parsed.data.mobile,
      channel: parsed.data.channel,
      purpose: "forgot_password",
      req,
    });
    if ("error" in result && result.status === 429) {
      res.status(429).json({ error: result.error });
      return;
    }
  }

  res.json({
    ok: true,
    message: "If an active account matches that mobile number, a 6-digit verification code has been sent.",
  });
});

router.post("/reset-password", async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Validation failed" });
    return;
  }
  const { mobile, code, newPassword } = parsed.data;
  const verified = await verifyAndConsumeOtp({ mobile, purpose: "forgot_password", code });
  if (!verified.ok) {
    res.status(401).json({ error: verified.error });
    return;
  }

  const [user] = await db
    .select({ id: usersTable.id, isActive: usersTable.isActive })
    .from(usersTable)
    .where(eq(usersTable.mobile, mobile))
    .limit(1);

  if (!user || !user.isActive) {
    res.status(404).json({ error: "Account not found." });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await db
    .update(usersTable)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(usersTable.id, user.id));

  await revokeUserSessions(user.id).catch((err) =>
    logger.warn({ err, userId: user.id }, "Failed to revoke sessions after password reset"),
  );

  res.json({ ok: true, message: "Password updated successfully. Please sign in with your new password." });
});

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
    return;
  }
  const { firstName, lastName, mobile, address, password, termsAccepted, notificationsConsent, policyVersion } =
    parsed.data;
  const normalizedPan = parsed.data.pan ? parsed.data.pan.toUpperCase() : null;

  const existingMobile = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.mobile, mobile))
    .limit(1);

  if (existingMobile.length > 0) {
    res.status(409).json({ error: "Mobile number already registered" });
    return;
  }

  if (normalizedPan) {
    const existingPan = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.pan, normalizedPan))
      .limit(1);

    if (existingPan.length > 0) {
      res.status(409).json({ error: "PAN already registered" });
      return;
    }
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let user;
  try {
    [user] = await db
      .insert(usersTable)
      .values({ firstName, lastName, mobile, pan: normalizedPan, address, passwordHash })
      .returning({
        id: usersTable.id,
        firstName: usersTable.firstName,
        lastName: usersTable.lastName,
        mobile: usersTable.mobile,
        pan: usersTable.pan,
        address: usersTable.address,
        createdAt: usersTable.createdAt,
      });
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "Mobile number or PAN already registered" });
      return;
    }
    throw error;
  }

  // Record DPDP consent receipts (best-effort if table hasn't been pushed yet)
  if (termsAccepted !== false) {
    try {
      await recordConsent({
        userId: user.id,
        mobile: user.mobile,
        consentType: "terms_privacy",
        granted: true,
        policyVersion: policyVersion ?? CURRENT_POLICY_VERSION,
        source: "register",
        req,
      });
      if (notificationsConsent) {
        await recordConsent({
          userId: user.id,
          mobile: user.mobile,
          consentType: "status_notifications",
          granted: true,
          policyVersion: policyVersion ?? CURRENT_POLICY_VERSION,
          source: "register",
          req,
        });
      }
    } catch (err) {
      logger.warn({ err }, "Could not append consent receipt on register");
    }
  }

  try {
    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.adminId = undefined;
    await saveSession(req);
  } catch {
    res.status(500).json({ error: "Session save failed" });
    return;
  }

  res.status(201).json({ user: formatUserResponse(user) });
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed" });
    return;
  }
  const { mobile, password } = parsed.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.mobile, mobile))
    .limit(1);

  const hashToCompare = user?.isActive ? user.passwordHash : DUMMY_BCRYPT_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  if (!user || !user.isActive || !valid) {
    res.status(401).json({ error: "Invalid mobile number or password" });
    return;
  }

  try {
    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.adminId = undefined;
    await saveSession(req);
  } catch {
    res.status(500).json({ error: "Session save failed" });
    return;
  }

  res.json({ user: formatUserResponse(user) });
});

router.post("/logout", (req, res) => {
  destroyAndClearSession(req, res);
});

router.get("/me", async (req, res) => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.session.userId))
    .limit(1);

  if (!user || !user.isActive) {
    req.session.destroy(() => {
      res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
      res.status(401).json({ error: "Not authenticated" });
    });
    return;
  }

  res.json({ user: formatUserResponse(user) });
});

export default router;
