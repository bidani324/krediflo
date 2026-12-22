/**
 * @fileoverview Authentication guard middleware for the DhanSync API server.
 *
 * All three middleware functions follow the Express `(req, res, next)` pattern:
 *   - On success → call `next()` to continue the middleware chain.
 *   - On failure → respond with HTTP 401 and short-circuit the chain.
 *
 * Session fields (`req.session.userId`, `req.session.adminId`) are populated by
 * the login handlers in `routes/auth.ts` and `routes/admin-auth.ts` respectively,
 * and their types are declared in `types/session.d.ts`.
 */

import { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS } from "../lib/session";

async function ensureActiveUserSession(req: Request, res: Response): Promise<boolean> {
  const userId = req.session.userId;
  if (!userId) return false;
  const [user] = await db
    .select({ isActive: usersTable.isActive })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (!user || !user.isActive) {
    req.session.destroy(() => {
      res.clearCookie(SESSION_COOKIE_NAME, SESSION_COOKIE_CLEAR_OPTIONS);
      res.status(401).json({ error: "Authentication required" });
    });
    return false;
  }
  return true;
}

/**
 * @description Express middleware that allows only authenticated, active portal users.
 */
export async function requireUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (!(await ensureActiveUserSession(req, res))) return;
  next();
}

/**
 * @description Express middleware that allows only authenticated admin operators.
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.adminId) {
    res.status(401).json({ error: "Admin authentication required" });
    return;
  }
  next();
}

/**
 * @description Express middleware that allows either an authenticated, active
 *   portal user OR an authenticated admin operator to proceed.
 */
export async function requireUserOrAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.session.adminId) {
    next();
    return;
  }
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  if (!(await ensureActiveUserSession(req, res))) return;
  next();
}
