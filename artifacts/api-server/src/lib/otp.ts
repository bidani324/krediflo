/**
 * @fileoverview Open-source OTP generation/verification engine and DPDP consent
 * audit logger.
 *
 * No external paid OTP vendor is required for the core challenge/verification
 * engine or consent ledger:
 *   - Generates cryptographically random 6-digit OTPs (`crypto.randomInt`).
 *   - Stores only per-challenge salted HMAC-SHA256 digests in `otp_challenges`.
 *   - Uses constant-time comparison (`crypto.timingSafeEqual`).
 *   - Enforces expiry (5 min), resend cooldown (45 s), and max attempts (5).
 *   - Dispatches OTP via whatever webhook/gateway endpoint is configured in
 *     **Admin → Development** (`otp_sms_gateway` or `otp_email_gateway`), or
 *     env vars (`OTP_GATEWAY_URL`, `OTP_GATEWAY_API_KEY`).
 *   - Supports open-source SMTP/Mailpit webhooks or commercial gateways
 *     (MSG91, Twilio, Fast2SMS, WhatsApp Cloud API) with zero code changes.
 *   - Appends immutable DPDP Act 2023 consent receipts to `user_consents`.
 */

import crypto from "node:crypto";
import { and, desc, eq, gt, isNull, lt, sql } from "drizzle-orm";
import type { Request } from "express";
import { db, otpChallengesTable, userConsentsTable } from "@workspace/db";
import { resolveApiEndpoint } from "./api-config";
import { isSafeHttpsUrl, assertPublicHost } from "./safe-fetch";
import { logger } from "./logger";

export type OtpChannel = "sms" | "email" | "whatsapp" | "webhook";
export type OtpPurpose = "login" | "register" | "forgot_password" | "bureau_consent";

export type ConsentType =
  | "terms_privacy"
  | "cibil_soft_pull"
  | "cibil_hard_pull"
  | "account_aggregator"
  | "mca_fetch"
  | "status_notifications";

export const CURRENT_POLICY_VERSION = "2026-12-v1";
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 45 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_PER_HOUR = 5;

const EPHEMERAL_OTP_SECRET = crypto.randomBytes(32).toString("hex");

function getOtpHmacSecret(): string {
  return (
    process.env.OTP_HMAC_SECRET?.trim() ||
    process.env.API_CONFIG_ENCRYPTION_KEY?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    EPHEMERAL_OTP_SECRET
  );
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(code: string, salt: string): string {
  return crypto
    .createHmac("sha256", getOtpHmacSecret())
    .update(`${salt}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(code: string, salt: string, expectedHex: string): boolean {
  const actualHex = hashOtpCode(code, salt);
  const a = Buffer.from(actualHex, "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getClientIp(req: Request): string | null {
  return (req.ip ?? req.socket?.remoteAddress)?.slice(0, 64) ?? null;
}

export interface DispatchOtpResult {
  sent: boolean;
  configured: boolean;
  expiresInSeconds: number;
  channel: OtpChannel;
  message: string;
}

export async function isOtpGatewayConfigured(channel: OtpChannel = "sms"): Promise<boolean> {
  const configKey = channel === "email" ? "otp_email_gateway" : "otp_sms_gateway";
  const resolved = await resolveApiEndpoint(configKey);
  return Boolean(resolved.url && isSafeHttpsUrl(resolved.url) && resolved.configured);
}

export async function createAndDispatchOtp(opts: {
  mobile: string;
  email?: string | null;
  channel?: OtpChannel;
  purpose: OtpPurpose;
  req: Request;
}): Promise<DispatchOtpResult | { error: string; status: number }> {
  const channel: OtpChannel = opts.channel ?? "sms";
  const configKey = channel === "email" ? "otp_email_gateway" : "otp_sms_gateway";
  const resolved = await resolveApiEndpoint(configKey);

  if (!resolved.url || !resolved.configured || !isSafeHttpsUrl(resolved.url)) {
    return {
      status: 503,
      error:
        "OTP delivery gateway is not configured yet. Please sign in with your password, or configure an SMS/Email OTP webhook in Admin → Development.",
    };
  }

  try {
    await assertPublicHost(new URL(resolved.url).hostname);
  } catch {
    return { status: 503, error: "Configured OTP gateway host is not permitted." };
  }

  const code = generateOtpCode();
  const salt = crypto.randomBytes(16).toString("hex");
  const codeHash = hashOtpCode(code, salt);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  // The per-mobile lock makes the cooldown and hourly cap hold under parallel requests.
  const limitError = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${"otp:" + opts.mobile}))`);
    const lastHour = await tx
      .select({ createdAt: otpChallengesTable.createdAt, purpose: otpChallengesTable.purpose })
      .from(otpChallengesTable)
      .where(
        and(
          eq(otpChallengesTable.mobile, opts.mobile),
          gt(otpChallengesTable.createdAt, new Date(Date.now() - 60 * 60 * 1000)),
        ),
      );
    if (
      lastHour.some(
        (r) => r.purpose === opts.purpose && r.createdAt.getTime() > Date.now() - OTP_COOLDOWN_MS,
      )
    ) {
      return "Please wait 45 seconds before requesting another OTP.";
    }
    if (lastHour.length >= OTP_MAX_PER_HOUR) {
      return "Too many OTP requests for this number. Please try again in an hour.";
    }
    await tx.insert(otpChallengesTable).values({
      mobile: opts.mobile,
      email: opts.email ?? null,
      channel,
      purpose: opts.purpose,
      codeHash,
      salt,
      attempts: 0,
      maxAttempts: OTP_MAX_ATTEMPTS,
      expiresAt,
      ipAddress: getClientIp(opts.req),
    });
    return null;
  });

  if (limitError) {
    return { status: 429, error: limitError };
  }

  const message = `Your Krediflo verification code is ${code}. Valid for 5 minutes. Do not share this OTP with anyone.`;

  try {
    const resp = await fetch(resolved.url, {
      method: resolved.method || "POST",
      headers: resolved.headers,
      body: JSON.stringify({
        mobile: opts.mobile,
        email: opts.email ?? undefined,
        channel,
        purpose: opts.purpose,
        otp: code,
        message,
        expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!resp.ok) {
      logger.warn({ status: resp.status, channel, purpose: opts.purpose }, "OTP gateway returned non-2xx");
      return { status: 502, error: "Could not deliver OTP right now. Please try again or use password sign-in." };
    }
  } catch (err) {
    logger.error({ err, channel, purpose: opts.purpose }, "OTP gateway dispatch failed");
    return { status: 502, error: "OTP delivery service is temporarily unreachable." };
  }

  return {
    sent: true,
    configured: true,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    channel,
    message: `OTP sent via ${channel.toUpperCase()}.`,
  };
}

export async function verifyAndConsumeOtp(opts: {
  mobile: string;
  purpose: OtpPurpose;
  code: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const now = new Date();
  const [challenge] = await db
    .select()
    .from(otpChallengesTable)
    .where(
      and(
        eq(otpChallengesTable.mobile, opts.mobile),
        eq(otpChallengesTable.purpose, opts.purpose),
        isNull(otpChallengesTable.consumedAt),
        gt(otpChallengesTable.expiresAt, now),
      ),
    )
    .orderBy(desc(otpChallengesTable.createdAt))
    .limit(1);

  if (!challenge) {
    return { ok: false, error: "OTP expired or not found. Please request a new code." };
  }

  // Reserve an attempt atomically so parallel guesses cannot exceed the limit.
  const [reserved] = await db
    .update(otpChallengesTable)
    .set({ attempts: sql`${otpChallengesTable.attempts} + 1` })
    .where(
      and(
        eq(otpChallengesTable.id, challenge.id),
        lt(otpChallengesTable.attempts, otpChallengesTable.maxAttempts),
        isNull(otpChallengesTable.consumedAt),
      ),
    )
    .returning({ id: otpChallengesTable.id });

  if (!reserved) {
    return { ok: false, error: "Too many incorrect attempts. Please request a new OTP." };
  }

  if (!verifyOtpHash(opts.code, challenge.salt, challenge.codeHash)) {
    return { ok: false, error: "Invalid OTP code. Please try again." };
  }

  // A code can be consumed only once, even by simultaneous correct requests.
  const [consumed] = await db
    .update(otpChallengesTable)
    .set({ consumedAt: now })
    .where(and(eq(otpChallengesTable.id, challenge.id), isNull(otpChallengesTable.consumedAt)))
    .returning({ id: otpChallengesTable.id });

  return consumed
    ? { ok: true }
    : { ok: false, error: "OTP already used. Please request a new code." };
}

export const CONSENT_TEXT_MAP: Record<ConsentType, string> = {
  terms_privacy:
    "I agree to Krediflo's Terms of Use and Privacy Policy, and consent to processing my contact details for loan assistance under the DPDP Act 2023.",
  cibil_soft_pull:
    "I authorize Krediflo to initiate a soft credit enquiry with credit bureaus to check my indicative eligibility (does not affect credit score).",
  cibil_hard_pull:
    "I authorize Krediflo and its regulated lending partners to fetch my credit report (CIBIL/bureau enquiry) for underwriting my loan application.",
  account_aggregator:
    "I consent to share my bank account statements securely via an RBI-licensed Account Aggregator for income verification.",
  mca_fetch:
    "I authorize Krediflo to retrieve publicly available company and director details from MCA21 for business verification.",
  status_notifications:
    "I consent to receive application status updates via SMS, WhatsApp, or email.",
};

export async function recordConsent(params: {
  userId?: number | null;
  mobile?: string | null;
  consentType: ConsentType;
  granted: boolean;
  consentText?: string;
  policyVersion?: string;
  source?: string;
  req: Request;
}) {
  const [inserted] = await db
    .insert(userConsentsTable)
    .values({
      userId: params.userId ?? null,
      mobile: params.mobile ?? null,
      consentType: params.consentType,
      policyVersion: params.policyVersion ?? CURRENT_POLICY_VERSION,
      consentText: params.consentText ?? CONSENT_TEXT_MAP[params.consentType],
      granted: params.granted,
      ipAddress: getClientIp(params.req),
      userAgent: String(params.req.headers["user-agent"] ?? "").slice(0, 300) || null,
      source: params.source ?? "web",
    })
    .returning();
  return inserted;
}
