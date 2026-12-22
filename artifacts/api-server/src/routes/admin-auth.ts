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
} from "../lib/session";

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

  if (!admin || !valid) {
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
