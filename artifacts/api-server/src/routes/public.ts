/**
 * @fileoverview Public lead/callback intake, DPDP consent ledger API, and
 * admin callback queue routes.
 */

import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db, callbackRequestsTable, userConsentsTable, usersTable } from "@workspace/db";
import { requireAdmin, requireUser } from "../middleware/auth";
import { authLimiter } from "../middleware/rate-limit";
import { recordConsent, type ConsentType } from "../lib/otp";
import { logger } from "../lib/logger";

const router = Router();

const callbackSchema = z.object({
  name: z.string().trim().min(2).max(120),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().email().max(150).optional().or(z.literal("")),
  loanType: z.enum(["home", "lap", "business", "personal"]).default("home"),
  loanAmount: z.coerce.number().int().min(10_000).max(500_000_000).optional(),
  city: z.string().trim().max(80).optional(),
  message: z.string().trim().max(500).optional(),
  source: z.string().trim().max(60).optional(),
  consentAccepted: z.boolean().refine((v) => v === true, "Please accept the Privacy Policy consent"),
});

router.post("/public/callback", authLimiter, async (req, res) => {
  const parsed = callbackSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Validation failed",
    });
  }
  const { name, mobile, email, loanType, loanAmount, city, message, source } = parsed.data;
  try {
    const [row] = await db
      .insert(callbackRequestsTable)
      .values({
        name,
        mobile,
        email: email || null,
        loanType,
        loanAmount: loanAmount ?? null,
        city: city || null,
        message: message || null,
        source: source || "web",
        status: "new",
      })
      .returning({ id: callbackRequestsTable.id, createdAt: callbackRequestsTable.createdAt });

    // Record DPDP contact consent receipt (best-effort so lead isn't lost)
    try {
      await recordConsent({
        userId: req.session.userId ?? null,
        mobile,
        consentType: "terms_privacy",
        granted: true,
        // Public form: the number is not verified, and the receipt says so.
        source: "callback_form_unverified",
        req,
      });
    } catch (consentErr) {
      logger.warn({ consentErr }, "Could not append consent receipt for callback");
    }

    return void res.status(201).json({ ok: true, id: row.id });
  } catch (err) {
    logger.error({ err }, "Failed to save callback request");
    return void res.status(500).json({
      error: "Could not save your request right now. Please try again later.",
    });
  }
});

const consentSchema = z.object({
  consentType: z.enum([
    "terms_privacy",
    "cibil_soft_pull",
    "cibil_hard_pull",
    "account_aggregator",
    "mca_fetch",
    "status_notifications",
  ]),
  granted: z.boolean(),
  policyVersion: z.string().trim().max(40).optional(),
  source: z.string().trim().max(60).optional(),
});

router.post("/consents", authLimiter, requireUser, async (req, res) => {
  const parsed = consentSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid consent payload",
    });
  }
  try {
    const [user] = await db
      .select({ mobile: usersTable.mobile })
      .from(usersTable)
      .where(eq(usersTable.id, req.session.userId!))
      .limit(1);
    const receipt = await recordConsent({
      userId: req.session.userId!,
      mobile: user?.mobile ?? null,
      consentType: parsed.data.consentType as ConsentType,
      granted: parsed.data.granted,
      policyVersion: parsed.data.policyVersion,
      source: parsed.data.source ?? "web",
      req,
    });
    return void res.status(201).json({ ok: true, receipt });
  } catch (err) {
    logger.error({ err }, "Failed to record consent");
    return void res.status(500).json({ error: "Could not record consent right now." });
  }
});

router.get("/consents/me", requireUser, async (req, res) => {
  try {
    const rows = await db
      .select()
      .from(userConsentsTable)
      .where(eq(userConsentsTable.userId, req.session.userId!))
      .orderBy(desc(userConsentsTable.createdAt))
      .limit(100);
    return void res.json({ consents: rows });
  } catch (err) {
    logger.error({ err }, "Failed to load user consents");
    return void res.status(500).json({ error: "Could not load consent history." });
  }
});

router.get("/admin/callbacks", requireAdmin, async (_req, res) => {
  try {
    const callbacks = await db
      .select()
      .from(callbackRequestsTable)
      .orderBy(desc(callbackRequestsTable.createdAt))
      .limit(200);
    return void res.json({ callbacks });
  } catch (err) {
    logger.error({ err }, "Failed to list callback requests");
    return void res.status(500).json({ error: "Could not load callback requests." });
  }
});

const statusSchema = z.object({
  status: z.enum(["new", "contacted", "closed"]),
});

router.patch("/admin/callbacks/:id", requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return void res.status(400).json({ error: "Invalid callback ID" });
  }
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "Invalid status" });
  }
  try {
    const [updated] = await db
      .update(callbackRequestsTable)
      .set({ status: parsed.data.status })
      .where(eq(callbackRequestsTable.id, id))
      .returning();
    if (!updated) return void res.status(404).json({ error: "Callback request not found" });
    return void res.json({ ok: true, callback: updated });
  } catch (err) {
    logger.error({ err, id }, "Failed to update callback status");
    return void res.status(500).json({ error: "Could not update callback status." });
  }
});

export default router;
