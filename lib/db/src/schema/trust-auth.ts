/**
 * @fileoverview Open-source OTP challenge, DPDP consent ledger, and callback
 * request tables.
 *
 * Design notes:
 *   - `otp_challenges` stores only salted HMAC-SHA256 hashes of OTP codes (never
 *     plaintext OTPs), with per-challenge attempt limits and expiration.
 *   - `user_consents` is an append-only audit ledger compliant with India's
 *     DPDP Act 2023 and RBI Digital Lending Directions.
 *   - `callback_requests` captures pre-login lead/support callback requests.
 */

import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const otpChallengesTable = pgTable(
  "otp_challenges",
  {
    id: serial("id").primaryKey(),
    mobile: text("mobile").notNull(),
    email: text("email"),
    channel: text("channel").notNull().default("sms"), // sms | email | whatsapp | webhook
    purpose: text("purpose").notNull(), // login | register | forgot_password | bureau_consent
    codeHash: text("code_hash").notNull(),
    salt: text("salt").notNull(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_otp_mobile_purpose").on(table.mobile, table.purpose, table.createdAt),
  ],
);

export const userConsentsTable = pgTable(
  "user_consents",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => usersTable.id, { onDelete: "set null" }),
    mobile: text("mobile"),
    consentType: text("consent_type").notNull(), // terms_privacy | cibil_soft_pull | cibil_hard_pull | account_aggregator | mca_fetch | status_notifications
    policyVersion: text("policy_version").notNull().default("2026-12-v1"),
    consentText: text("consent_text").notNull(),
    granted: boolean("granted").notNull().default(true),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    source: text("source").notNull().default("web"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_consents_user").on(table.userId, table.createdAt),
    index("idx_consents_mobile").on(table.mobile, table.createdAt),
  ],
);

export const callbackRequestsTable = pgTable("callback_requests", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  mobile: text("mobile").notNull(),
  email: text("email"),
  loanType: text("loan_type").notNull().default("home"),
  loanAmount: integer("loan_amount"),
  city: text("city"),
  message: text("message"),
  source: text("source").notNull().default("web"),
  status: text("status").notNull().default("new"), // new | contacted | closed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type OtpChallengeRow = typeof otpChallengesTable.$inferSelect;
export type UserConsentRow = typeof userConsentsTable.$inferSelect;
export type CallbackRequestRow = typeof callbackRequestsTable.$inferSelect;
