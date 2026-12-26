/** API subrouters, mounted at /api. Keep upload routes ahead of the general loan routes. */
import { Router, type IRouter, type RequestHandler } from "express";
import calculatorsRouter from "./calculators";
import { verificationLimiter, authLimiter } from "../middleware/rate-limit";
import healthRouter from "./health";
import loansRouter from "./loans";
import authRouter from "./auth";
import adminAuthRouter from "./admin-auth";
import surepassRouter from "./surepass";
import finpassRouter from "./finpass";
import adminUsersRouter from "./admin-users";
import adminQuickCheckRouter from "./admin-quick-check";
import adminDevelopmentRouter from "./admin-development";
import profileRouter from "./profile";
import uploadsRouter from "./uploads";
import publicRouter from "./public";
import pagesRouter from "./pages";

const router: IRouter = Router();

// Login and verification writes are throttled; session polling and downloads are not.
function limitPostsOnly(limiter: RequestHandler): RequestHandler {
  return (req, res, next) =>
    req.method === "POST" ? limiter(req, res, next) : next();
}

router.use(healthRouter);
// Auth: rate-limit only POST /login, /register, /logout, /otp/* — not GET /me or /session.
router.use("/auth", limitPostsOnly(authLimiter), authRouter);
router.use("/admin/auth", limitPostsOnly(authLimiter), adminAuthRouter);
// Verification: rate-limit only POSTs that trigger paid third-party API calls.
// GET document downloads and status polls stay on the generous global limiter.
const limitVerificationPosts = limitPostsOnly(verificationLimiter);

router.use("/admin/development", adminDevelopmentRouter);
router.use("/admin/quick-check", limitVerificationPosts, adminQuickCheckRouter);
router.use("/surepass", limitVerificationPosts, surepassRouter);
router.use("/finpass", limitVerificationPosts, finpassRouter);
router.use(publicRouter);
router.use(pagesRouter);
router.use(adminUsersRouter);
router.use(profileRouter);
router.use(uploadsRouter);
router.use(loansRouter);
router.use(calculatorsRouter);

export default router;
