/**
 * @fileoverview Admin authentication routes for the DhanSync API server.
 *
 * Security model:
 *   - Sessions are regenerated on login to prevent session fixation.
 *   - Mutual exclusivity: sets `adminId` and clears `userId`.
 *   - Dummy bcrypt comparison mitigates timing-based email enumeration.
 *   - Logout clears cookie with matching security flags.
 */

import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { adminsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import {
  DUMMY_BCRYPT_HASH,
  regenerateSession,
  saveSession,
  destroyAndClearSession,
  revokeOtherAdminSessions,
} from "../lib/session";
import { BCRYPT_ROUNDS } from "../config/constants";
import { isCompromisedPassword } from "../lib/compromised-password";
import { requireAdmin } from "../middleware/auth";

const router = Router();

const loginSchema = z.object({
  email:    z.string().email().max(254),
  password: z.string().min(1).max(128),
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed" });
    return;
  }
  const { email, password } = parsed.data;

  const [admin] = await db
    .select()
    .from(adminsTable)
    .where(eq(adminsTable.email, email.toLowerCase()))
    .limit(1);

  const hashToCompare = admin ? admin.passwordHash : DUMMY_BCRYPT_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  if (!admin || !valid || isCompromisedPassword(password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  try {
    await regenerateSession(req);
    req.session.adminId = admin.id;
    req.session.userId = undefined;
    await saveSession(req);
  } catch {
    res.status(500).json({ error: "Session save failed" });
    return;
  }

  res.json({ admin: { id: admin.id, name: admin.name, email: admin.email } });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12, "New password must be at least 12 characters").max(72),
});

router.post("/change-password", requireAdmin, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Validation failed" });
    return;
  }
  const { currentPassword, newPassword } = parsed.data;
  const adminId = req.session.adminId!;
  const [admin] = await db.select().from(adminsTable).where(eq(adminsTable.id, adminId)).limit(1);
  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    res.status(400).json({ error: "Current password is incorrect" });
    return;
  }
  if (newPassword === currentPassword || isCompromisedPassword(newPassword)) {
    res.status(400).json({ error: "Choose a different new password" });
    return;
  }
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await db.update(adminsTable).set({ passwordHash }).where(eq(adminsTable.id, adminId));
  await revokeOtherAdminSessions(adminId, req.sessionID);
  res.json({ ok: true });
});

router.post("/logout", (req, res) => {
  destroyAndClearSession(req, res);
});

router.get("/me", async (req, res) => {
  if (!req.session.adminId) {
    res.status(401).json({ error: "Not authenticated as admin" });
    return;
  }

  const [admin] = await db
    .select({ id: adminsTable.id, name: adminsTable.name, email: adminsTable.email })
    .from(adminsTable)
    .where(eq(adminsTable.id, req.session.adminId))
    .limit(1);

  if (!admin) {
    res.status(401).json({ error: "Admin not found" });
    return;
  }

  res.json({ admin });
});

export default router;
