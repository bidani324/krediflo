/**
 * @fileoverview Dynamic API endpoint & encrypted credential registry.
 *
 * Allows admins to edit external API endpoints and rotate/add API keys from the
 * Development tab without modifying source code or redeploying.
 *
 * Security:
 *   - Keys & secrets are encrypted at rest with AES-256-GCM using a key derived
 *     from `API_CONFIG_ENCRYPTION_KEY` (or `SESSION_SECRET`).
 *   - Plaintext secrets are NEVER returned to the browser — only masked previews.
 *   - Overrides are cached briefly in memory and invalidated immediately on edit.
 */

import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db, apiConfigsTable, type ApiConfigRow } from "@workspace/db";
import { SUREPASS, FINPASS } from "../config/constants";
import { logger } from "./logger";

export type ApiProvider = "surepass" | "finpass" | "comm_cibil" | "custom";
export type ApiAuthType = "bearer" | "header_key_secret" | "x_api_key" | "none";
export type ApiHttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface BuiltInApiDefinition {
  key: string;
  provider: ApiProvider;
  label: string;
  description: string;
  method: ApiHttpMethod;
  defaultUrl: string;
  authType: ApiAuthType;
  envKeyName?: string;
  envSecretName?: string;
}

export const BUILT_IN_API_CONFIGS: readonly BuiltInApiDefinition[] = [
  {
    key: "surepass_cibil_score",
    provider: "surepass",
    label: "CIBIL Score",
    description: "Fetches the applicant's numeric TransUnion CIBIL score.",
    method: "POST",
    defaultUrl: `${SUREPASS.BASE_URL}/credit-report-cibil/score`,
    authType: "bearer",
    envKeyName: "SUREPASS_TOKEN",
  },
  {
    key: "surepass_cibil_pdf",
    provider: "surepass",
    label: "CIBIL Full Report PDF",
    description: "Fetches the full credit report PDF (or signed S3 link).",
    method: "POST",
    defaultUrl: `${SUREPASS.BASE_URL}/credit-report-cibil/fetch-report-pdf`,
    authType: "bearer",
    envKeyName: "SUREPASS_TOKEN",
  },
  {
    key: "surepass_pan",
    provider: "surepass",
    label: "PAN Comprehensive",
    description: "Verifies PAN status, registered name, category, and Aadhaar link.",
    method: "POST",
    defaultUrl: `${SUREPASS.BASE_URL}/pan/pan-comprehensive`,
    authType: "bearer",
    envKeyName: "SUREPASS_TOKEN",
  },
  {
    key: "surepass_mca_create",
    provider: "surepass",
    label: "MCA Create Order",
    description: "Creates an asynchronous MCA company document fetch order.",
    method: "POST",
    defaultUrl: `${SUREPASS.BASE_URL}/mca-api/create-order`,
    authType: "bearer",
    envKeyName: "SUREPASS_TOKEN",
  },
  {
    key: "surepass_mca_status",
    provider: "surepass",
    label: "MCA Order Status",
    description: "Polls an MCA order status. Use :orderId placeholder in URL.",
    method: "GET",
    defaultUrl: `${SUREPASS.BASE_URL}/mca-api/status/:orderId`,
    authType: "bearer",
    envKeyName: "SUREPASS_TOKEN",
  },
  {
    key: "surepass_mca_list",
    provider: "surepass",
    label: "MCA Order List",
    description: "Lists all MCA document orders for admin review.",
    method: "GET",
    defaultUrl: `${SUREPASS.BASE_URL}/mca-api/order-list`,
    authType: "bearer",
    envKeyName: "SUREPASS_TOKEN",
  },
  {
    key: "finpass_aa_init",
    provider: "finpass",
    label: "AA Consent Init",
    description: "Initiates an Account Aggregator consent session for bank data.",
    method: "POST",
    defaultUrl: `${FINPASS.BASE_URL}/services/account-aggregator/init`,
    authType: "header_key_secret",
    envKeyName: "FINPASS_API_KEY",
    envSecretName: "FINPASS_API_SECRET",
  },
  {
    key: "finpass_aa_pdf",
    provider: "finpass",
    label: "AA Fetch Statement PDF",
    description: "Downloads the bank statement PDF after AA consent approval.",
    method: "POST",
    defaultUrl: `${FINPASS.BASE_URL}/services/account-aggregator/fetch-statement-pdf`,
    authType: "header_key_secret",
    envKeyName: "FINPASS_API_KEY",
    envSecretName: "FINPASS_API_SECRET",
  },
  {
    key: "finpass_aa_json",
    provider: "finpass",
    label: "AA Fetch JSON Report",
    description: "Downloads the structured bank statement JSON report.",
    method: "POST",
    defaultUrl: `${FINPASS.BASE_URL}/services/account-aggregator/fetch-json-report`,
    authType: "header_key_secret",
    envKeyName: "FINPASS_API_KEY",
    envSecretName: "FINPASS_API_SECRET",
  },
  {
    key: "finpass_aa_refresh",
    provider: "finpass",
    label: "AA Refresh Data",
    description: "Refreshes Account Aggregator data for an approved consent.",
    method: "POST",
    defaultUrl: `${FINPASS.BASE_URL}/services/account-aggregator/refresh-data`,
    authType: "header_key_secret",
    envKeyName: "FINPASS_API_KEY",
    envSecretName: "FINPASS_API_SECRET",
  },
  {
    key: "finpass_comm_cibil",
    provider: "comm_cibil",
    label: "Commercial CIBIL Fetch",
    description: "Fetches business/entity commercial credit bureau report.",
    method: "POST",
    defaultUrl: `${FINPASS.BASE_URL}/services/credit-report-commercial/fetch`,
    authType: "header_key_secret",
    envKeyName: "COMM_CIBIL_API_KEY",
    envSecretName: "COMM_CIBIL_API_SECRET",
  },
  {
    key: "otp_sms_gateway",
    provider: "custom",
    label: "OTP SMS / WhatsApp Gateway Webhook",
    description: "Optional POST webhook for open-source or commercial SMS/WhatsApp OTP delivery (e.g. MSG91, Twilio, Fast2SMS, ntfy, or self-hosted relay). Receives { mobile, otp, purpose, message }.",
    method: "POST",
    defaultUrl: process.env.OTP_GATEWAY_URL?.trim() || "",
    authType: "bearer",
    envKeyName: "OTP_GATEWAY_API_KEY",
  },
  {
    key: "otp_email_gateway",
    provider: "custom",
    label: "OTP Email Gateway Webhook",
    description: "Optional POST webhook for open-source SMTP/email relays (e.g. Mailpit, Postal, Resend, Listmonk) to send OTP codes or password resets. Receives { email, mobile, otp, purpose, message }.",
    method: "POST",
    defaultUrl: process.env.OTP_EMAIL_GATEWAY_URL?.trim() || "",
    authType: "bearer",
    envKeyName: "OTP_EMAIL_GATEWAY_API_KEY",
  },
] as const;

export const BUILT_IN_BY_KEY = new Map<string, BuiltInApiDefinition>(
  BUILT_IN_API_CONFIGS.map((def) => [def.key, def]),
);

/* ─── AES-256-GCM Secret Encryption ──────────────────────────────────────── */

const EPHEMERAL_DEV_KEY = crypto.randomBytes(32);

export function hasPersistentEncryptionKey(): boolean {
  return Boolean(
    process.env.API_CONFIG_ENCRYPTION_KEY?.trim() || process.env.SESSION_SECRET?.trim(),
  );
}

function getEncryptionKey(): Buffer {
  const source =
    process.env.API_CONFIG_ENCRYPTION_KEY?.trim() || process.env.SESSION_SECRET?.trim();
  if (!source) return EPHEMERAL_DEV_KEY;
  return crypto.createHash("sha256").update(source).digest();
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string | null | undefined): string | null {
  if (!payload) return null;
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") return null;
  try {
    const iv = Buffer.from(parts[1], "base64");
    const authTag = Buffer.from(parts[2], "base64");
    const ciphertext = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
  } catch {
    logger.warn("Failed to decrypt stored API config secret — encryption key may have changed");
    return null;
  }
}

export function maskSecret(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.length <= 4) return "••••";
  return `••••${value.slice(-4)}`;
}

/* ─── Cache & Resolver ────────────────────────────────────────────────────── */

const CACHE_TTL_MS = 15_000;
let cachedRows: { expiresAt: number; map: Map<string, ApiConfigRow> } | null = null;

export function invalidateApiConfigCache(): void {
  cachedRows = null;
}

async function loadAllRows(): Promise<Map<string, ApiConfigRow>> {
  if (cachedRows && cachedRows.expiresAt > Date.now()) {
    return cachedRows.map;
  }
  const map = new Map<string, ApiConfigRow>();
  try {
    const rows = await db.select().from(apiConfigsTable);
    for (const row of rows) map.set(row.key, row);
    cachedRows = { expiresAt: Date.now() + CACHE_TTL_MS, map };
  } catch (err) {
    // Allow app to keep working on env fallbacks before `db push` creates api_configs
    logger.warn({ err }, "Could not load api_configs table — falling back to built-in defaults");
  }
  return map;
}

export interface ResolvedApiEndpoint {
  key: string;
  url: string;
  method: ApiHttpMethod;
  authType: ApiAuthType;
  apiKey: string | null;
  apiSecret: string | null;
  headers: Record<string, string>;
  configured: boolean;
}

export function buildAuthHeaders(
  authType: ApiAuthType,
  apiKey: string | null,
  apiSecret: string | null,
): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authType === "bearer" && apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  } else if (authType === "header_key_secret") {
    if (apiKey) headers["x-api-key"] = apiKey;
    if (apiSecret) headers["x-api-secret"] = apiSecret;
  } else if (authType === "x_api_key" && apiKey) {
    headers["x-api-key"] = apiKey;
  }
  return headers;
}

export function formatEndpointUrl(
  template: string,
  params: Record<string, string> = {},
): string {
  let result = template;
  for (const [k, v] of Object.entries(params)) {
    result = result.replace(`:${k}`, encodeURIComponent(v));
  }
  return result;
}

export async function resolveApiEndpoint(
  key: string,
  params?: Record<string, string>,
): Promise<ResolvedApiEndpoint> {
  const builtIn = BUILT_IN_BY_KEY.get(key);
  const rows = await loadAllRows();
  const row = rows.get(key);

  const authType = ((row?.authType ?? builtIn?.authType ?? "bearer") as ApiAuthType);
  const method = ((row?.method ?? builtIn?.method ?? "POST") as ApiHttpMethod);
  const rawUrl = row?.endpointUrl ?? builtIn?.defaultUrl ?? "";
  const url = params ? formatEndpointUrl(rawUrl, params) : rawUrl;

  const envKey = builtIn?.envKeyName ? process.env[builtIn.envKeyName]?.trim() || null : null;
  const envSecret = builtIn?.envSecretName
    ? process.env[builtIn.envSecretName]?.trim() || null
    : null;

  const dbKey = decryptSecret(row?.apiKeyEncrypted);
  const dbSecret = decryptSecret(row?.apiSecretEncrypted);

  const apiKey = dbKey ?? envKey;
  const apiSecret = dbSecret ?? envSecret;

  const configured =
    Boolean(url) &&
    (authType === "none" ||
      (authType === "header_key_secret" ? Boolean(apiKey && apiSecret) : Boolean(apiKey)));

  return {
    key,
    url,
    method,
    authType,
    apiKey,
    apiSecret,
    headers: buildAuthHeaders(authType, apiKey, apiSecret),
    configured,
  };
}

export interface ApiConfigView {
  key: string;
  provider: ApiProvider;
  label: string;
  description: string | null;
  method: ApiHttpMethod;
  endpointUrl: string;
  defaultUrl: string | null;
  authType: ApiAuthType;
  isBuiltIn: boolean;
  isOverridden: boolean;
  hasApiKey: boolean;
  maskedApiKey: string | null;
  apiKeySource: "database" | "env" | "none";
  hasApiSecret: boolean;
  maskedApiSecret: string | null;
  apiSecretSource: "database" | "env" | "none";
  envKeyName: string | null;
  envSecretName: string | null;
  decryptionWarning: boolean;
  updatedAt: string | null;
}

export async function listApiConfigViews(): Promise<ApiConfigView[]> {
  const rows = await loadAllRows();
  const views: ApiConfigView[] = [];

  for (const def of BUILT_IN_API_CONFIGS) {
    const row = rows.get(def.key);
    const dbKey = decryptSecret(row?.apiKeyEncrypted);
    const dbSecret = decryptSecret(row?.apiSecretEncrypted);
    const envKey = def.envKeyName ? process.env[def.envKeyName]?.trim() || null : null;
    const envSecret = def.envSecretName ? process.env[def.envSecretName]?.trim() || null : null;
    const decryptionWarning = Boolean(
      (row?.apiKeyEncrypted && !dbKey) || (row?.apiSecretEncrypted && !dbSecret),
    );

    const apiKeySource = dbKey ? "database" : envKey ? "env" : "none";
    const apiSecretSource = dbSecret ? "database" : envSecret ? "env" : "none";

    views.push({
      key: def.key,
      provider: def.provider,
      label: row?.label ?? def.label,
      description: row?.description ?? def.description,
      method: (row?.method ?? def.method) as ApiHttpMethod,
      endpointUrl: row?.endpointUrl ?? def.defaultUrl,
      defaultUrl: def.defaultUrl,
      authType: (row?.authType ?? def.authType) as ApiAuthType,
      isBuiltIn: true,
      isOverridden: Boolean(row),
      hasApiKey: Boolean(dbKey || envKey),
      maskedApiKey: maskSecret(dbKey ?? envKey),
      apiKeySource,
      hasApiSecret: Boolean(dbSecret || envSecret),
      maskedApiSecret: maskSecret(dbSecret ?? envSecret),
      apiSecretSource,
      envKeyName: def.envKeyName ?? null,
      envSecretName: def.envSecretName ?? null,
      decryptionWarning,
      updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
    });
  }

  // Append custom admin-created endpoints
  for (const row of rows.values()) {
    if (BUILT_IN_BY_KEY.has(row.key)) continue;
    const dbKey = decryptSecret(row.apiKeyEncrypted);
    const dbSecret = decryptSecret(row.apiSecretEncrypted);
    const decryptionWarning = Boolean(
      (row.apiKeyEncrypted && !dbKey) || (row.apiSecretEncrypted && !dbSecret),
    );
    views.push({
      key: row.key,
      provider: (row.provider as ApiProvider) || "custom",
      label: row.label,
      description: row.description,
      method: row.method as ApiHttpMethod,
      endpointUrl: row.endpointUrl,
      defaultUrl: null,
      authType: row.authType as ApiAuthType,
      isBuiltIn: false,
      isOverridden: true,
      hasApiKey: Boolean(dbKey),
      maskedApiKey: maskSecret(dbKey),
      apiKeySource: dbKey ? "database" : "none",
      hasApiSecret: Boolean(dbSecret),
      maskedApiSecret: maskSecret(dbSecret),
      apiSecretSource: dbSecret ? "database" : "none",
      envKeyName: null,
      envSecretName: null,
      decryptionWarning,
      updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
    });
  }

  return views;
}

export async function getApiConfigRowByKey(key: string): Promise<ApiConfigRow | null> {
  const [row] = await db
    .select()
    .from(apiConfigsTable)
    .where(eq(apiConfigsTable.key, key))
    .limit(1);
  return row ?? null;
}
