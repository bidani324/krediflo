/**
 * @fileoverview Admin Development routes — manage external API endpoints and keys.
 *
 * All routes require admin authentication (`requireAdmin`).
 * Plaintext API keys/secrets are encrypted at rest with AES-256-GCM and are
 * NEVER returned in API responses (only masked previews and source badges).
 *
 * Routes:
 *   GET    /api/admin/development/configs             — list all built-in & custom endpoints
 *   POST   /api/admin/development/configs             — create a custom API endpoint
 *   PUT    /api/admin/development/configs/:key        — edit endpoint URL, method, authType, key/secret
 *   POST   /api/admin/development/configs/:key/reset  — reset a built-in endpoint to defaults
 *   DELETE /api/admin/development/configs/:key        — delete a custom endpoint
 *   POST   /api/admin/development/configs/:key/test   — safe HTTPS reachability test (HEAD)
 */

import { Router } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db, apiConfigsTable } from "@workspace/db";
import { requireAdmin } from "../middleware/auth";
import {
  BUILT_IN_BY_KEY,
  listApiConfigViews,
  getApiConfigRowByKey,
  resolveApiEndpoint,
  encryptSecret,
  invalidateApiConfigCache,
  hasPersistentEncryptionKey,
} from "../lib/api-config";
import { isSafeHttpsUrl, assertPublicHost } from "../lib/safe-fetch";
import { logger } from "../lib/logger";

const router = Router();
router.use(requireAdmin);

const KEY_RE = /^[a-z0-9][a-z0-9_-]{1,63}$/;
const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
const AUTH_TYPES = ["bearer", "header_key_secret", "x_api_key", "none"] as const;
const PROVIDERS = ["surepass", "finpass", "comm_cibil", "custom"] as const;

function validateEndpointUrl(rawUrl: string): boolean {
  const probeUrl = rawUrl.replace(/:([a-zA-Z_][a-zA-Z0-9_]*)/g, "sample-id");
  return isSafeHttpsUrl(probeUrl);
}

const createConfigSchema = z.object({
  key: z.string().trim().toLowerCase().regex(KEY_RE, "Key must be lowercase letters, numbers, _ or - (2-64 chars)"),
  provider: z.enum(PROVIDERS).default("custom"),
  label: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional(),
  method: z.enum(HTTP_METHODS).default("POST"),
  endpointUrl: z.string().trim().max(500).refine(validateEndpointUrl, "Endpoint URL must be a valid public HTTPS URL"),
  authType: z.enum(AUTH_TYPES).default("bearer"),
  apiKey: z.string().trim().max(1000).optional(),
  apiSecret: z.string().trim().max(1000).optional(),
});

const updateConfigSchema = z.object({
  label: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).optional(),
  method: z.enum(HTTP_METHODS).optional(),
  endpointUrl: z.string().trim().max(500).refine(validateEndpointUrl, "Endpoint URL must be a valid public HTTPS URL").optional(),
  authType: z.enum(AUTH_TYPES).optional(),
  apiKey: z.string().trim().max(1000).optional(),
  apiSecret: z.string().trim().max(1000).optional(),
  clearApiKey: z.boolean().optional(),
  clearApiSecret: z.boolean().optional(),
});

router.get("/configs", async (_req, res) => {
  try {
    const configs = await listApiConfigViews();
    return void res.json({
      configs,
      persistentEncryptionKey: hasPersistentEncryptionKey(),
    });
  } catch (err) {
    logger.error({ err }, "Failed to list API configs");
    return void res.status(500).json({ error: "Failed to load API configurations." });
  }
});

router.post("/configs", async (req, res) => {
  const parsed = createConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Validation failed",
      details: parsed.error.issues,
    });
  }
  const { key, provider, label, description, method, endpointUrl, authType, apiKey, apiSecret } =
    parsed.data;

  if (BUILT_IN_BY_KEY.has(key)) {
    return void res.status(409).json({ error: "A built-in endpoint already uses this key." });
  }

  try {
    const existing = await getApiConfigRowByKey(key);
    if (existing) {
      return void res.status(409).json({ error: "An endpoint with this key already exists." });
    }

    await db.insert(apiConfigsTable).values({
      key,
      provider,
      label,
      description: description || null,
      method,
      endpointUrl,
      authType,
      apiKeyEncrypted: apiKey ? encryptSecret(apiKey) : null,
      apiSecretEncrypted: apiSecret ? encryptSecret(apiSecret) : null,
      updatedByAdminId: req.session.adminId ?? null,
    });

    invalidateApiConfigCache();
    const configs = await listApiConfigViews();
    return void res.status(201).json({
      ok: true,
      config: configs.find((c) => c.key === key) ?? null,
      configs,
    });
  } catch (err) {
    logger.error({ err, key }, "Failed to create custom API config");
    return void res.status(500).json({ error: "Could not save endpoint. Ensure the database schema is pushed." });
  }
});

router.put("/configs/:key", async (req, res) => {
  const key = String(req.params.key ?? "").trim().toLowerCase();
  if (!KEY_RE.test(key)) {
    return void res.status(400).json({ error: "Invalid endpoint key." });
  }

  const parsed = updateConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Validation failed",
      details: parsed.error.issues,
    });
  }

  const builtIn = BUILT_IN_BY_KEY.get(key);
  let existing;
  try {
    existing = await getApiConfigRowByKey(key);
  } catch (err) {
    logger.error({ err, key }, "Failed to query api_configs");
    return void res.status(500).json({ error: "Database schema not ready. Run db push for api_configs." });
  }

  if (!builtIn && !existing) {
    return void res.status(404).json({ error: "Endpoint configuration not found." });
  }

  const nextUrl = parsed.data.endpointUrl ?? existing?.endpointUrl ?? builtIn!.defaultUrl;
  const nextMethod = parsed.data.method ?? existing?.method ?? builtIn!.method;
  const nextAuthType = parsed.data.authType ?? existing?.authType ?? builtIn!.authType;
  const nextLabel = parsed.data.label ?? existing?.label ?? builtIn!.label;
  const nextDescription =
    parsed.data.description !== undefined
      ? parsed.data.description || null
      : existing?.description ?? builtIn?.description ?? null;

  let nextKeyEncrypted = existing?.apiKeyEncrypted ?? null;
  if (parsed.data.clearApiKey) {
    nextKeyEncrypted = null;
  } else if (parsed.data.apiKey && parsed.data.apiKey.length > 0) {
    nextKeyEncrypted = encryptSecret(parsed.data.apiKey);
  }

  let nextSecretEncrypted = existing?.apiSecretEncrypted ?? null;
  if (parsed.data.clearApiSecret) {
    nextSecretEncrypted = null;
  } else if (parsed.data.apiSecret && parsed.data.apiSecret.length > 0) {
    nextSecretEncrypted = encryptSecret(parsed.data.apiSecret);
  }

  try {
    if (existing) {
      await db
        .update(apiConfigsTable)
        .set({
          label: nextLabel,
          description: nextDescription,
          method: nextMethod,
          endpointUrl: nextUrl,
          authType: nextAuthType,
          apiKeyEncrypted: nextKeyEncrypted,
          apiSecretEncrypted: nextSecretEncrypted,
          updatedByAdminId: req.session.adminId ?? null,
          updatedAt: new Date(),
        })
        .where(eq(apiConfigsTable.key, key));
    } else {
      await db.insert(apiConfigsTable).values({
        key,
        provider: builtIn!.provider,
        label: nextLabel,
        description: nextDescription,
        method: nextMethod,
        endpointUrl: nextUrl,
        authType: nextAuthType,
        apiKeyEncrypted: nextKeyEncrypted,
        apiSecretEncrypted: nextSecretEncrypted,
        updatedByAdminId: req.session.adminId ?? null,
      });
    }

    invalidateApiConfigCache();
    const configs = await listApiConfigViews();
    return void res.json({
      ok: true,
      config: configs.find((c) => c.key === key) ?? null,
      configs,
    });
  } catch (err) {
    logger.error({ err, key }, "Failed to update API config");
    return void res.status(500).json({ error: "Could not update endpoint configuration." });
  }
});

router.post("/configs/:key/reset", async (req, res) => {
  const key = String(req.params.key ?? "").trim().toLowerCase();
  if (!BUILT_IN_BY_KEY.has(key)) {
    return void res.status(400).json({ error: "Only built-in endpoints can be reset to defaults." });
  }

  try {
    await db.delete(apiConfigsTable).where(eq(apiConfigsTable.key, key));
    invalidateApiConfigCache();
    const configs = await listApiConfigViews();
    return void res.json({
      ok: true,
      config: configs.find((c) => c.key === key) ?? null,
      configs,
    });
  } catch (err) {
    logger.error({ err, key }, "Failed to reset API config");
    return void res.status(500).json({ error: "Could not reset endpoint configuration." });
  }
});

router.delete("/configs/:key", async (req, res) => {
  const key = String(req.params.key ?? "").trim().toLowerCase();
  if (BUILT_IN_BY_KEY.has(key)) {
    return void res.status(400).json({ error: "Built-in endpoints cannot be deleted. Use Reset instead." });
  }

  try {
    const [deleted] = await db
      .delete(apiConfigsTable)
      .where(eq(apiConfigsTable.key, key))
      .returning({ key: apiConfigsTable.key });
    if (!deleted) {
      return void res.status(404).json({ error: "Custom endpoint not found." });
    }
    invalidateApiConfigCache();
    const configs = await listApiConfigViews();
    return void res.json({ ok: true, configs });
  } catch (err) {
    logger.error({ err, key }, "Failed to delete custom API config");
    return void res.status(500).json({ error: "Could not delete endpoint configuration." });
  }
});

router.post("/configs/:key/test", async (req, res) => {
  const key = String(req.params.key ?? "").trim().toLowerCase();
  if (!KEY_RE.test(key)) {
    return void res.status(400).json({ ok: false, error: "Invalid endpoint key." });
  }

  const resolved = await resolveApiEndpoint(key, { orderId: "health-check" });
  if (!resolved.url || !isSafeHttpsUrl(resolved.url)) {
    return void res.status(400).json({ ok: false, error: "Endpoint URL is invalid or blocked." });
  }

  try {
    const parsed = new URL(resolved.url);
    await assertPublicHost(parsed.hostname);
  } catch {
    return void res.status(400).json({ ok: false, error: "Host failed public network safety check." });
  }

  const start = Date.now();
  try {
    // Safe non-billable probe: HEAD request without forwarding credentials
    const resp = await fetch(resolved.url, {
      method: "HEAD",
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    const latencyMs = Date.now() - start;
    return void res.json({
      ok: true,
      reachable: true,
      status: resp.status,
      latencyMs,
      configured: resolved.configured,
    });
  } catch (err) {
    const latencyMs = Date.now() - start;
    return void res.status(502).json({
      ok: false,
      reachable: false,
      latencyMs,
      configured: resolved.configured,
      error: err instanceof Error ? err.message : "Connection failed",
    });
  }
});

export default router;
