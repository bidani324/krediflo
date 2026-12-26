/**
 * @fileoverview Session lifecycle security helpers.
 *
 * Provides session regeneration (fixation protection), cookie clearing with
 * matching attributes, immediate session revocation for deactivated/deleted/
 * password-reset users, and a dummy bcrypt hash for constant-time login errors.
 */

import type { Request, Response } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

const isProduction = process.env.NODE_ENV === "production";

export const SESSION_COOKIE_NAME = "connect.sid";

export const SESSION_COOKIE_CLEAR_OPTIONS = {
  path: "/",
  httpOnly: true,
  secure: isProduction,
  sameSite: (isProduction ? "none" : "lax") as "none" | "lax",
};

/**
 * Valid bcrypt hash (cost 10) used solely for dummy password comparison when
 * a login identifier does not exist, keeping response timing uniform.
 */
export const DUMMY_BCRYPT_HASH =
  "$2b$10$CwTycUXWue0Thq9StjUM0uJ8uP2rG1Y7r6m3E3tJ8vE9u9s0K6x2K";

/**
 * Regenerates the session ID in place (mitigating session fixation) while
 * keeping the session ready for storing new authenticated identity fields.
 */
export function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

/**
 * Saves the session explicitly before sending the HTTP response.
 */
export function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

/**
 * Destroys the active session and clears the session cookie with matching flags.
 */
export function destroyAndClearSession(req: Request, res: Response): void {
  req.session.destroy(() => {
    res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
    res.json({ ok: true });
  });
}

/**
 * Deletes all persisted PostgreSQL sessions belonging to a given portal user.
 * Called on password reset, deactivation (`isActive: false`), and deletion.
 */
export async function revokeUserSessions(userId: number): Promise<void> {
  await db.execute(
    sql`DELETE FROM "user_sessions" WHERE ("sess"->>'userId') = ${String(userId)}`,
  );
}

/** Signs an admin out everywhere except the session making the request. */
export async function revokeOtherAdminSessions(adminId: number, currentSid: string): Promise<void> {
  await db.execute(
    sql`DELETE FROM "user_sessions" WHERE ("sess"->>'adminId') = ${String(adminId)} AND "sid" <> ${currentSid}`,
  );
}
