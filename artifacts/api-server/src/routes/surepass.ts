/**
 * @fileoverview Surepass KYC API proxy routes for the DhanSync API server.
 *
 * Acts as a secure server-side proxy so the `SUREPASS_TOKEN` bearer token is
 * NEVER exposed to the browser.  All routes validate the caller's session
 * and ownership before forwarding to the Surepass API.
 *
 * Supported KYC document types:
 *   - CIBIL credit report (PDF + score)  → POST /api/surepass/cibil
 *   - PAN comprehensive verification      → POST /api/surepass/pan
 *   - MCA company & director data         → POST /api/surepass/mca/create-order
 *                                           GET  /api/surepass/mca/status/:orderId
 *                                           GET  /api/surepass/mca/order-list
 *   - Document download (base64 PDF/ZIP)  → GET  /api/surepass/document/:docId/download
 *
 * Fire-and-forget pattern:
 *   Each fetch endpoint responds immediately with `{ ok: true, docId }` and
 *   performs the actual Surepass API call asynchronously in the background.
 *   The frontend polls the document status via the loan detail endpoint.
 *   `GET /api/surepass/mca/status/:orderId` also self-heals stuck MCA records
 *   by persisting terminal status snapshots to the database.
 */

import { Router } from "express";
import { db, loansTable } from "@workspace/db";
import { documentsTable, applicantsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";
import { requireAdmin, requireUserOrAdmin } from "../middleware/auth";
import { assertApplicantAccess, assertDocumentAccess } from "../middleware/ownership";
import { clientErrorMessage } from "../lib/client-error";
import { setDownloadHeaders } from "../lib/safe-fetch";
import { resolveApiEndpoint } from "../lib/api-config";
import {
  getOrCreateDoc,
  setDocFetching,
  setDocFailed,
  runCibilFetch,
  runPanFetch,
  persistMcaOrderSnapshot,
} from "../lib/surepass";
import { logger } from "../lib/logger";

const router = Router();

const cibilSchema = z.object({
  applicantId: z.number().int(),
  gender: z.enum(["male", "female", "other"]).optional(),
});

router.post("/cibil", requireUserOrAdmin, async (req, res) => {
  const parsed = cibilSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "applicantId required" });
  }
  const { applicantId, gender } = parsed.data;
  if (!(await assertApplicantAccess(req, res, applicantId))) return;

  const [applicant] = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.id, applicantId))
    .limit(1);

  if (!applicant) {
    return void res.status(404).json({ error: "Applicant not found" });
  }

  const doc = await getOrCreateDoc(applicantId, "cibil_report");
  await setDocFetching(doc.id);

  // Respond immediately — background processing below
  res.json({ ok: true, docId: doc.id, message: "CIBIL fetch initiated" });

  void runCibilFetch(applicant, doc.id, gender).catch((err) => {
    logger.error({ err, docId: doc.id }, "Unhandled CIBIL fetch error");
  });
});

const panSchema = z.object({
  applicantId: z.number().int(),
});

router.post("/pan", requireUserOrAdmin, async (req, res) => {
  const parsed = panSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "applicantId required" });
  }
  const { applicantId } = parsed.data;
  if (!(await assertApplicantAccess(req, res, applicantId))) return;

  const [applicant] = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.id, applicantId))
    .limit(1);

  if (!applicant) {
    return void res.status(404).json({ error: "Applicant not found" });
  }

  const doc = await getOrCreateDoc(applicantId, "pan_verification");
  await setDocFetching(doc.id);

  res.json({ ok: true, docId: doc.id, message: "PAN verification initiated" });

  void runPanFetch(applicant, doc.id).catch((err) => {
    logger.error({ err, docId: doc.id }, "Unhandled PAN fetch error");
  });
});

const mcaCreateSchema = z.object({
  applicantId: z.number().int(),
  cinNumber: z.string().trim().min(1).max(32),
});

router.post("/mca/create-order", requireUserOrAdmin, async (req, res) => {
  const parsed = mcaCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "applicantId and cinNumber required" });
  }
  const { applicantId, cinNumber } = parsed.data;
  if (!(await assertApplicantAccess(req, res, applicantId))) return;

  const [applicant] = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.id, applicantId))
    .limit(1);

  if (!applicant) {
    return void res.status(404).json({ error: "Applicant not found" });
  }

  const doc = await getOrCreateDoc(applicantId, "mca_data");
  await setDocFetching(doc.id);

  // Respond immediately — background processing below
  res.json({ ok: true, docId: doc.id, message: "MCA order creation initiated" });

  const createCfg = await resolveApiEndpoint("surepass_mca_create");
  if (!createCfg.configured) {
    await setDocFailed(doc.id, "MCA verification service is not configured. Add an API key in Admin → Development or set SUREPASS_TOKEN.");
    return;
  }

  try {
    // ── Step 1: Create order ──────────────────────────────────────────────────
    const createResp = await fetch(createCfg.url, {
      method: createCfg.method,
      headers: createCfg.headers,
      body: createCfg.method === "GET" ? undefined : JSON.stringify({ entity_id: cinNumber }),
    });

    const createData = (await createResp.json()) as Record<string, unknown>;

    if (!createResp.ok || (createData as { success?: boolean })?.success === false) {
      await setDocFailed(doc.id, JSON.stringify(createData));
      return;
    }

    // Surepass returns client_id (not order_id) as the polling key
    const clientId: string | undefined =
      (createData as { data?: { client_id?: string }; client_id?: string })?.data?.client_id ??
      (createData as { client_id?: string })?.client_id;

    // Save order_created state with client_id
    await db
      .update(documentsTable)
      .set({
        data: {
          stage: "order_created",
          clientId,
          cinNumber,
          createResponse: createData,
        },
      })
      .where(eq(documentsTable.id, doc.id));

    if (!clientId) {
      await setDocFailed(doc.id, "No client_id in create-order response");
      return;
    }

    // ── Step 2: Poll status until completed (max ~90s) ────────────────────────
    const MAX_POLLS = 15;
    const POLL_INTERVAL_MS = 6000;
    let statusData: Record<string, any> | null = null;
    let terminalStatus: string | null = null;

    for (let i = 0; i < MAX_POLLS; i++) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));

      const statusCfg = await resolveApiEndpoint("surepass_mca_status", { orderId: clientId });
      const statusResp = await fetch(statusCfg.url, {
        method: statusCfg.method,
        headers: statusCfg.headers,
      });
      statusData = (await statusResp.json()) as Record<string, any>;
      const orderStatus = statusData?.data?.status ?? statusData?.status;

      if (orderStatus === "completed" || orderStatus === "failed" || orderStatus === "error") {
        terminalStatus = await persistMcaOrderSnapshot(doc.id, applicantId, clientId, cinNumber, statusData);
        break;
      }

      await db
        .update(documentsTable)
        .set({
          data: {
            stage: "polling",
            clientId,
            cinNumber,
            pollCount: i + 1,
            orderStatus,
            statusData,
          },
        })
        .where(eq(documentsTable.id, doc.id));
    }

    // Do NOT mark the document as fetched if Surepass never reached a terminal state.
    if (!terminalStatus) {
      await db
        .update(documentsTable)
        .set({
          status: "pending",
          data: {
            stage: "polling_timeout",
            clientId,
            cinNumber,
            orderStatus: statusData?.data?.status ?? "pending",
            message: "MCA order is still processing. Check order status to sync the result.",
            statusData,
          },
        })
        .where(eq(documentsTable.id, doc.id));
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await setDocFailed(doc.id, message);
  }
});

router.get("/mca/status/:orderId", requireUserOrAdmin, async (req, res) => {
  const orderId = String(req.params.orderId);

  // Locate matching MCA document record (enforces ownership for non-admins and
  // allows self-healing stuck fetching/pending docs when Surepass finishes).
  const candidateRows = await db
    .select({
      docId: documentsTable.id,
      applicantId: documentsTable.applicantId,
      status: documentsTable.status,
      data: documentsTable.data,
      loanUserId: loansTable.userId,
    })
    .from(documentsTable)
    .innerJoin(applicantsTable, eq(documentsTable.applicantId, applicantsTable.id))
    .innerJoin(loansTable, eq(applicantsTable.loanId, loansTable.id))
    .where(eq(documentsTable.docType, "mca_data"));

  const matchedRow = candidateRows.find((r) => (r.data as Record<string, unknown> | null)?.clientId === orderId);

  if (!req.session.adminId) {
    if (!matchedRow || matchedRow.loanUserId !== req.session.userId) {
      return void res.status(404).json({ error: "Order not found" });
    }
  }

  try {
    const statusCfg = await resolveApiEndpoint("surepass_mca_status", { orderId });
    const response = await fetch(statusCfg.url, {
      method: statusCfg.method,
      headers: statusCfg.headers,
    });
    const data = (await response.json()) as Record<string, any>;
    const orderStatus = data?.data?.status ?? data?.status ?? "unknown";

    if (
      matchedRow &&
      (matchedRow.status === "fetching" || matchedRow.status === "pending") &&
      (orderStatus === "completed" || orderStatus === "failed" || orderStatus === "error")
    ) {
      const cinNumber = String((matchedRow.data as Record<string, unknown> | null)?.cinNumber ?? "");
      await persistMcaOrderSnapshot(matchedRow.docId, matchedRow.applicantId, orderId, cinNumber, data);
    }

    // Sanitize: return only the fields the client needs — never raw vendor
    // payloads, signature keys, or vendor-identifying metadata.
    return void res.json({
      orderId,
      status: orderStatus,
      completedAt: data?.data?.completed_at ?? null,
    });
  } catch (err: unknown) {
    return void res.status(500).json({ error: clientErrorMessage(err) });
  }
});

// Lists every MCA order across all applicants — admin-only.
router.get("/mca/order-list", requireAdmin, async (_req, res) => {
  try {
    const listCfg = await resolveApiEndpoint("surepass_mca_list");
    const response = await fetch(listCfg.url, {
      method: listCfg.method,
      headers: listCfg.headers,
    });
    const data = (await response.json()) as Record<string, any>;
    // Sanitize: project each order down to client-relevant fields only.
    const rawOrders: Record<string, unknown>[] = Array.isArray(data?.data?.orders)
      ? data.data.orders
      : Array.isArray(data?.data) ? data.data : [];
    return void res.json({
      orders: rawOrders.map((o) => ({
        orderId: o?.order_id ?? o?.id ?? null,
        status: o?.status ?? "unknown",
        createdAt: o?.created_at ?? null,
      })),
    });
  } catch (err: unknown) {
    return void res.status(500).json({ error: clientErrorMessage(err) });
  }
});

router.get("/document/:docId/download", requireUserOrAdmin, async (req, res) => {
  const docId = Number(req.params.docId);
  if (isNaN(docId)) return void res.status(400).json({ error: "Invalid docId" });
  if (!(await assertDocumentAccess(req, res, docId))) return;

  const [doc] = await db
    .select()
    .from(documentsTable)
    .where(eq(documentsTable.id, docId))
    .limit(1);

  if (!doc) return void res.status(404).json({ error: "Document not found" });
  if (!doc.fileData) return void res.status(404).json({ error: "No file data available" });

  const buffer = Buffer.from(doc.fileData, "base64");
  const fileName = doc.fileName ?? "document.pdf";
  const isZip = fileName.endsWith(".zip");
  const contentType = isZip ? "application/zip" : "application/pdf";
  setDownloadHeaders(res, contentType, fileName, { contentLength: buffer.length });
  return void res.send(buffer);
});

export default router;
