/**
 * @fileoverview Admin Quick Check — standalone API lookup routes.
 *
 * Lets admins fetch live KYC / credit data by entering basic details directly,
 * without needing an existing loan file or applicant record.
 *
 * All routes require admin authentication (`requireAdmin`).
 * Results are returned synchronously in the HTTP response — no fire-and-forget.
 *
 * Routes:
 *   POST /api/admin/quick-check/cibil             — CIBIL score + PDF (Surepass)
 *   POST /api/admin/quick-check/pan               — PAN Comprehensive (Surepass)
 *   POST /api/admin/quick-check/mca               — MCA company / director data (Surepass)
 *   POST /api/admin/quick-check/commercial-cibil  — Commercial CIBIL (FINpass)
 */

import { Router } from "express";
import { z } from "zod/v4";
import { requireAdmin } from "../middleware/auth";
import { clientErrorMessage } from "../lib/client-error";
import { analyseStatement, analysisWorkbook, BankAnalysisError } from "../lib/bank-analysis";
import { fetchSafeBinary } from "../lib/safe-fetch";
import { resolveApiEndpoint } from "../lib/api-config";

const router = Router();
router.use(requireAdmin);


/* ─── CIBIL Quick Check ───────────────────────────────────────────────────── */
/**
 * POST /api/admin/quick-check/cibil
 * Body: { pan, mobile, name, gender? }
 * Returns a minimal projection: { ok, score, pdfBase64?, fileName? }.
 * Raw vendor payloads are never returned to any API client.
 */
router.post("/cibil", async (req, res) => {
  const schema = z.object({
    pan:    z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/),
    mobile: z.string().trim().regex(/^[6-9]\d{9}$/),
    name:   z.string().trim().min(1).max(120),
    gender: z.enum(["male", "female", "other"]).optional().default("male"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "pan, mobile, and name are required" });
  }
  const { pan, mobile, name, gender } = parsed.data;

  const body = { mobile, pan, name, gender, consent: "Y" };

  try {
    const [scoreCfg, pdfCfg] = await Promise.all([
      resolveApiEndpoint("surepass_cibil_score"),
      resolveApiEndpoint("surepass_cibil_pdf"),
    ]);

    // Score
    let scoreValue: number | null = null;
    if (scoreCfg.configured) {
      try {
        const scoreResp = await fetch(scoreCfg.url, {
          method: scoreCfg.method,
          headers: scoreCfg.headers,
          body: scoreCfg.method === "GET" ? undefined : JSON.stringify(body),
        });
        const scoreData = (await scoreResp.json()) as Record<string, unknown>;
        const sd = (scoreData as any)?.data;
        const raw = sd?.cibil_score ?? sd?.credit_score ?? sd?.score ?? null;
        if (raw != null) scoreValue = Number(raw);
      } catch { /* non-fatal */ }
    }

    // PDF
    if (!pdfCfg.configured) {
      return void res.status(502).json({ ok: false, error: "CIBIL endpoint is not configured. Configure it in Admin → Development." });
    }
    const pdfResp = await fetch(pdfCfg.url, {
      method: pdfCfg.method,
      headers: pdfCfg.headers,
      body: pdfCfg.method === "GET" ? undefined : JSON.stringify(body),
    });

    const ct = pdfResp.headers.get("content-type") ?? "";

    if (ct.includes("application/pdf") || ct.includes("application/octet-stream")) {
      const buf = await pdfResp.arrayBuffer();
      const pdfBase64 = Buffer.from(buf).toString("base64");
      const fileName = `cibil_${pan.toUpperCase()}_${Date.now()}.pdf`;
      return void res.json({ ok: true, score: scoreValue, pdfBase64, fileName });
    }

    const pdfData = (await pdfResp.json()) as Record<string, unknown>;
    const pd = (pdfData as any)?.data;
    if (!scoreValue) {
      const raw = pd?.cibil_score ?? pd?.credit_score ?? pd?.score ?? null;
      if (raw != null) scoreValue = Number(raw);
    }

    const pdfLink: string | undefined = pd?.credit_report_link ?? pd?.report_link;
    if (pdfLink) {
      try {
        const pdfBytes = await fetchSafeBinary(pdfLink);
        if (pdfBytes) {
          const pdfBase64 = pdfBytes.toString("base64");
          const fileName = `cibil_${pan.toUpperCase()}_${Date.now()}.pdf`;
          return void res.json({ ok: true, score: scoreValue, pdfBase64, fileName });
        }
      } catch { /* non-fatal */ }
    }

    if (!pdfResp.ok || (pdfData as any)?.success === false) {
      return void res.status(502).json({ ok: false, error: "CIBIL report is currently unavailable" });
    }
    return void res.json({ ok: true, score: scoreValue, pdfBase64: null, fileName: null });
  } catch (err: any) {
    return void res.status(500).json({ ok: false, error: "Internal error" });
  }
});

/* ─── PAN Quick Check ─────────────────────────────────────────────────────── */
/**
 * POST /api/admin/quick-check/pan
 * Body: { pan }
 * Returns a minimal projection: { ok, panStatus, registeredName, category, aadhaarLinked }.
 */
router.post("/pan", async (req, res) => {
  const schema = z.object({ pan: z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "Valid 10-character PAN is required" });
  }
  try {
    const panCfg = await resolveApiEndpoint("surepass_pan");
    if (!panCfg.configured) {
      return void res.status(502).json({ ok: false, error: "PAN endpoint is not configured. Configure it in Admin → Development." });
    }
    const resp = await fetch(panCfg.url, {
      method: panCfg.method,
      headers: panCfg.headers,
      body: panCfg.method === "GET"
        ? undefined
        : JSON.stringify({ id_number: parsed.data.pan, masked_aadhaar_variant: "v2" }),
    });
    const data = (await resp.json()) as Record<string, unknown>;
    if (!resp.ok || (data as any)?.success === false) {
      return void res.status(502).json({ ok: false, error: "PAN verification is currently unavailable" });
    }
    const pd = (data as any)?.data ?? {};
    return void res.json({
      ok: true,
      panStatus: pd.status ?? pd.pan_status ?? "unknown",
      registeredName: pd.full_name ?? pd.name ?? null,
      category: pd.category ?? null,
      aadhaarLinked: pd.aadhaar_linked ?? pd.aadhaar_seeding_status ?? null,
    });
  } catch (err: any) {
    return void res.status(500).json({ ok: false, error: "Internal error" });
  }
});

/* ─── MCA Quick Check ─────────────────────────────────────────────────────── */
async function buildMcaStatusProjection(
  clientId: string,
  cinNumber: string,
  statusData: Record<string, any>,
) {
  const sd = statusData?.data ?? {};
  const orderStatus: string = sd.status ?? statusData?.status ?? "unknown";

  const zipUrl: string | undefined = sd.zip?.zip_url;
  let zipBase64: string | null = null;
  let zipFileName: string | null = null;
  if (orderStatus === "completed" && zipUrl) {
    try {
      const zipBytes = await fetchSafeBinary(zipUrl);
      if (zipBytes) {
        zipBase64 = zipBytes.toString("base64");
        zipFileName = `mca_${cinNumber || clientId}_${Date.now()}.zip`;
      }
    } catch { /* non-fatal */ }
  }

  return {
    ok: true,
    pending: orderStatus !== "completed" && orderStatus !== "failed" && orderStatus !== "error",
    orderStatus,
    entityName: sd.entity_name,
    cinNumber: cinNumber || sd.entity_id || null,
    clientId,
    totalDocuments: sd.total_documents ?? 0,
    completedDocuments: sd.completed_documents ?? 0,
    documents: Array.isArray(sd.documents)
      ? sd.documents.map((d: any) => ({
          name: d?.document_name ?? d?.name ?? null,
          status: d?.status ?? null,
        }))
      : [],
    zipBase64,
    zipFileName,
  };
}

/**
 * POST /api/admin/quick-check/mca
 * Body: { cinNumber }
 * Creates the Surepass MCA order and returns immediately (with initial status)
 * so the client can poll GET /api/admin/quick-check/mca/:clientId without
 * hitting reverse-proxy timeouts.
 */
router.post("/mca", async (req, res) => {
  const schema = z.object({ cinNumber: z.string().trim().min(1).max(32) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "cinNumber is required" });
  }
  const { cinNumber } = parsed.data;

  try {
    const createCfg = await resolveApiEndpoint("surepass_mca_create");
    if (!createCfg.configured) {
      return void res.status(502).json({ ok: false, error: "MCA endpoint is not configured. Configure it in Admin → Development." });
    }
    const createResp = await fetch(createCfg.url, {
      method: createCfg.method,
      headers: createCfg.headers,
      body: createCfg.method === "GET" ? undefined : JSON.stringify({ entity_id: cinNumber }),
    });
    const createData = (await createResp.json()) as Record<string, unknown>;
    if (!createResp.ok || (createData as any)?.success === false) {
      return void res.status(502).json({ ok: false, error: "MCA order creation failed" });
    }

    const clientId: string | undefined =
      (createData as any)?.data?.client_id ?? (createData as any)?.client_id;
    if (!clientId) {
      return void res.status(502).json({ ok: false, error: "MCA order creation failed" });
    }

    // Check status once right away in case Surepass completes synchronously
    try {
      const statusCfg = await resolveApiEndpoint("surepass_mca_status", { orderId: clientId });
      const statusResp = await fetch(statusCfg.url, {
        method: statusCfg.method,
        headers: statusCfg.headers,
      });
      if (statusResp.ok) {
        const statusData = (await statusResp.json()) as Record<string, any>;
        return void res.json(await buildMcaStatusProjection(clientId, cinNumber, statusData));
      }
    } catch { /* fall through to pending response */ }

    return void res.json({
      ok: true,
      pending: true,
      orderStatus: "processing",
      cinNumber,
      clientId,
      totalDocuments: 0,
      completedDocuments: 0,
      documents: [],
      zipBase64: null,
      zipFileName: null,
    });
  } catch (err: any) {
    return void res.status(500).json({ ok: false, error: "Internal error" });
  }
});

/**
 * GET /api/admin/quick-check/mca/:clientId
 * Polls a previously created MCA order once and returns the minimal projection.
 */
router.get("/mca/:clientId", async (req, res) => {
  const clientId = String(req.params.clientId ?? "").trim();
  if (!clientId || clientId.length > 128) {
    return void res.status(400).json({ ok: false, error: "clientId is required" });
  }
  const cinNumber = typeof req.query.cinNumber === "string" ? req.query.cinNumber.trim() : "";

  try {
    const statusCfg = await resolveApiEndpoint("surepass_mca_status", { orderId: clientId });
    const statusResp = await fetch(statusCfg.url, {
      method: statusCfg.method,
      headers: statusCfg.headers,
    });
    const statusData = (await statusResp.json()) as Record<string, any>;
    if (!statusResp.ok || statusData?.success === false) {
      return void res.status(502).json({ ok: false, error: "Unable to check MCA order status" });
    }
    return void res.json(await buildMcaStatusProjection(clientId, cinNumber, statusData));
  } catch {
    return void res.status(500).json({ ok: false, error: "Internal error" });
  }
});

/* ─── Commercial CIBIL Quick Check ───────────────────────────────────────── */
/**
 * POST /api/admin/quick-check/commercial-cibil
 * Body: { pan, businessName, reportType? }
 * Returns a minimal projection: { ok, fileBase64?, fileName? } — the report file
 * the admin explicitly requested, never the raw vendor payload.
 */
router.post("/commercial-cibil", async (req, res) => {
  const schema = z.object({
    pan:          z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/),
    businessName: z.string().trim().min(1).max(200),
    reportType:   z.enum(["html", "pdf", "json"]).optional().default("html"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "Valid PAN and businessName are required" });
  }
  const { pan, businessName, reportType } = parsed.data;

  try {
    const commCfg = await resolveApiEndpoint("finpass_comm_cibil");
    if (!commCfg.configured) {
      return void res.status(502).json({ ok: false, error: "Commercial CIBIL endpoint is not configured. Configure it in Admin → Development." });
    }
    const resp = await fetch(commCfg.url, {
      method: commCfg.method,
      headers: commCfg.headers,
      body: commCfg.method === "GET"
        ? undefined
        : JSON.stringify({ business_name: businessName, pan, consent: "Y", report_type: reportType }),
    });
    const data = (await resp.json()) as Record<string, unknown>;
    if (!resp.ok || (data as any)?.success === false) {
      return void res.status(502).json({ ok: false, error: "Commercial CIBIL report is currently unavailable" });
    }

    const reportLink: string | undefined =
      (data as any)?.data?.report_url ??
      (data as any)?.data?.html_report_url ??
      (data as any)?.data?.pdf_url ??
      (data as any)?.data?.credit_report_link;

    let fileBase64: string | null = null;
    let fileName: string | null = null;
    if (reportLink) {
      try {
        const fileBytes = await fetchSafeBinary(reportLink);
        if (fileBytes) {
          fileBase64 = fileBytes.toString("base64");
          const ext = reportType === "pdf" ? "pdf" : "html";
          fileName = `commercial_cibil_${pan}.${ext}`;
        }
      } catch { /* non-fatal */ }
    }

    return void res.json({ ok: true, fileBase64, fileName });
  } catch (err: any) {
    return void res.status(500).json({ ok: false, error: "Internal error" });
  }
});

/* ─── Account Aggregator Quick Check ──────────────────────────────────────── */
/**
 * POST /api/admin/quick-check/aa
 * Body: { mobile, pan?, name?, consentType? }
 * Initiates an AA consent session directly (no applicant record needed).
 * Returns the consent redirect URL for the customer to complete.
 */
router.post("/aa", async (req, res) => {
  const schema = z.object({
    mobile:      z.string().trim().regex(/^[6-9]\d{9}$/),
    pan:         z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/).optional(),
    name:        z.string().trim().min(1).max(120).optional(),
    consentType: z.enum(["ONETIME", "PERIODIC"]).optional().default("ONETIME"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "mobile (10 digits) is required" });
  }
  const { mobile, pan, consentType } = parsed.data;

  try {
    const body: Record<string, string> = {
      mobile_number: mobile,
      consent_type:  consentType,
    };
    if (pan) body.pan = pan.toUpperCase();

    const aaCfg = await resolveApiEndpoint("finpass_aa_init");
    if (!aaCfg.configured) {
      return void res.status(502).json({ ok: false, error: "Account Aggregator endpoint is not configured. Configure it in Admin → Development." });
    }
    const resp = await fetch(aaCfg.url, {
      method:  aaCfg.method,
      headers: aaCfg.headers,
      body:    aaCfg.method === "GET" ? undefined : JSON.stringify(body),
    });

    const data = await resp.json() as Record<string, unknown>;

    if (!resp.ok || (data as any)?.success === false) {
      return void res.status(502).json({
        ok:    false,
        error: clientErrorMessage(
          new Error((data as any)?.message ?? "AA init failed"),
          "Banking gateway temporarily unavailable. Please try again shortly.",
        ),
      });
    }

    const d = (data as any)?.data ?? data;
    const clientId:    string | undefined = d?.client_id;
    const redirectUrl: string | undefined = d?.redirect_url ?? d?.url ?? d?.consent_url;

    // FINpass sometimes embeds requestId in the redirect URL hash fragment
    let requestId: string | undefined = d?.request_id;
    if (!requestId && redirectUrl) {
      try {
        const hashPart  = redirectUrl.split("#")[1] ?? "";
        const queryPart = hashPart.split("?")[1] ?? "";
        requestId = new URLSearchParams(queryPart).get("requestId") ?? undefined;
      } catch { /* leave undefined */ }
    }

    return void res.json({
      ok: true,
      clientId,
      requestId,
      redirectUrl,
      consentType,
      mobile,
    });
  } catch (err: any) {
    return void res.status(500).json({ ok: false, error: clientErrorMessage(err) });
  }
});

/* ─── BSA Quick Check ─────────────────────────────────────────────────────── */
/**
 * POST /api/admin/quick-check/bsa
 * Body: { fileData (base64 PDF), fileName }
 * Uploads the bank statement PDF, polls for analysis result (max 90 s),
 * and returns the result + XLSX base64 when available.
 */
router.post("/bsa", async (req, res) => {
  const schema = z.object({
    fileData: z.string().min(1),
    fileName: z.string().optional().default("bank_statement.pdf"),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return void res.status(400).json({ error: "fileData (base64 PDF) is required" });
  }
  const { fileData: base64 } = parsed.data;

  try {
    const analysis = await analyseStatement(base64);
    const workbook = await analysisWorkbook(analysis);
    res.setHeader("Cache-Control", "no-store");
    return void res.json({
      ok: true, analysis, xlsxBase64: workbook.toString("base64"), xlsxFileName: "Bank_Analysis.xlsx",
    });
  } catch (err: any) {
    return void res.status(err instanceof BankAnalysisError ? err.status : 500).json({
      ok: false, error: err instanceof BankAnalysisError ? err.message : "Bank statement analysis is temporarily unavailable.",
    });
  }
});

export default router;
