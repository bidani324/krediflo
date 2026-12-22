/**
 * @fileoverview User authentication routes for the DhanSync API server.
 *
 * Security model:
 *   - Passwords are hashed with bcrypt (cost factor `BCRYPT_ROUNDS`, max 128 chars).
 *   - Sessions are regenerated on register/login to prevent session fixation.
 *   - Cookies are cleared with matching attributes on logout.
 *   - Dummy bcrypt comparison mitigates timing-based account enumeration.
 *   - Deactivated users (`isActive = false`) are rejected on both `/login` and `/me`.
 *   - PAN numbers are masked before being returned to the client.
 */

import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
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
} from "../lib/session";

const router = Router();

const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName:  z.string().trim().min(1).max(100),
  mobile:    z.string().regex(/^[6-9]\d{9}$/, "Invalid Indian mobile number"),
  pan:       z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format"),
  address:   z.string().trim().max(500).optional(),
  password:  z.string().min(8).max(128),
});

const loginSchema = z.object({
  mobile:   z.string().min(1).max(20),
  password: z.string().min(1).max(128),
});

function maskPan(pan: string): string {
  return pan.slice(0, 5).replace(/./g, "X") + pan.slice(5);
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error
    && (error as { code?: string }).code === "23505";
}

router.post("/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
    return;
  }
  const { firstName, lastName, mobile, pan, address, password } = parsed.data;

  const existingMobile = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.mobile, mobile))
    .limit(1);

  if (existingMobile.length > 0) {
    res.status(409).json({ error: "Mobile number already registered" });
    return;
  }

  const existingPan = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.pan, pan))
    .limit(1);

  if (existingPan.length > 0) {
    res.status(409).json({ error: "PAN already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  let user;
  try {
    [user] = await db
      .insert(usersTable)
      .values({ firstName, lastName, mobile, pan, address, passwordHash })
      .returning({
        id:        usersTable.id,
        firstName: usersTable.firstName,
        lastName:  usersTable.lastName,
        mobile:    usersTable.mobile,
        pan:       usersTable.pan,
        address:   usersTable.address,
        createdAt: usersTable.createdAt,
      });
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "Mobile number or PAN already registered" });
      return;
    }
    throw error;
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

  res.status(201).json({ user: { ...user, pan: maskPan(user.pan) } });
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

  // Constant-time dummy comparison when missing/inactive to reduce timing leakage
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

  res.json({
    user: {
      id:        user.id,
      firstName: user.firstName,
      lastName:  user.lastName,
      mobile:    user.mobile,
      pan:       maskPan(user.pan),
      address:   user.address,
      createdAt: user.createdAt,
    },
  });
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

  res.json({
    user: {
      id:        user.id,
      firstName: user.firstName,
      lastName:  user.lastName,
      mobile:    user.mobile,
      pan:       maskPan(user.pan),
      address:   user.address,
      createdAt: user.createdAt,
    },
  });
});

export default router;
