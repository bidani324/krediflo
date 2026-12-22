/**
 * @fileoverview Shared Surepass KYC helpers and background fetch orchestration.
 *
 * Used by both `/api/surepass/*` and loan/applicant routes (`/applicants/:id/fetch-docs`
 * and `/admin/create-application` when `fetchDocs: true`) so document procurement
 * always goes through real Surepass API calls instead of simulated mock data.
 */

import { db } from "@workspace/db";
import { documentsTable, applicantsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { fetchSafeBinary } from "./safe-fetch";
import { resolveApiEndpoint } from "./api-config";

export type Gender = "male" | "female" | "other";

export interface ApplicantForKyc {
  id: number;
  firstName: string;
  lastName: string;
  mobile: string;
  pan: string;
}

export async function getOrCreateDoc(applicantId: number, docType: string) {
  const [existing] = await db
    .select()
    .from(documentsTable)
    .where(
      and(
        eq(documentsTable.applicantId, applicantId),
        eq(documentsTable.docType, docType as never),
      ),
    )
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(documentsTable)
    .values({ applicantId, docType: docType as never, status: "pending" })
    .returning();

  return created;
}

export async function setDocFetching(docId: number): Promise<void> {
  await db
    .update(documentsTable)
    .set({ status: "fetching" })
    .where(eq(documentsTable.id, docId));
}

export async function setDocFetched(
  docId: number,
  data: object,
  fileName?: string,
  fileData?: string,
): Promise<void> {
  await db
    .update(documentsTable)
    .set({
      status: "fetched",
      data,
      fileName: fileName ?? null,
      fileData: fileData ?? null,
      fetchedAt: new Date(),
    })
    .where(eq(documentsTable.id, docId));
}

export async function setDocFailed(docId: number, error: string): Promise<void> {
  await db
    .update(documentsTable)
    .set({ status: "failed", data: { error } })
    .where(eq(documentsTable.id, docId));
}

function buildCibilBody(applicant: ApplicantForKyc, gender?: Gender): Record<string, string> {
  const body: Record<string, string> = {
    mobile: applicant.mobile,
    pan: applicant.pan,
    name: `${applicant.firstName} ${applicant.lastName}`.trim(),
    consent: "Y",
  };
  if (gender) {
    body.gender = gender;
  }
  return body;
}

/**
 * Runs the Surepass CIBIL score + PDF fetch in the background and persists the result.
 * Resolves URLs and API keys dynamically from the Admin Development configuration
 * (with environment variable fallbacks).
 */
export async function runCibilFetch(
  applicant: ApplicantForKyc,
  docId: number,
  gender?: Gender,
): Promise<void> {
  const [scoreCfg, pdfCfg] = await Promise.all([
    resolveApiEndpoint("surepass_cibil_score"),
    resolveApiEndpoint("surepass_cibil_pdf"),
  ]);
  if (!scoreCfg.configured && !pdfCfg.configured) {
    await setDocFailed(docId, "CIBIL verification service is not configured. Add an API key in Admin → Development or set SUREPASS_TOKEN.");
    return;
  }

  const requestBody = buildCibilBody(applicant, gender);

  try {
    // ── Step 1: Score endpoint ────────────────────────────────────────────────
    let scoreValue: number | null = null;
    let scoreRaw: Record<string, unknown> = {};

    if (scoreCfg.configured) {
      try {
        const scoreResp = await fetch(scoreCfg.url, {
          method: scoreCfg.method,
          headers: scoreCfg.headers,
          body: scoreCfg.method === "GET" ? undefined : JSON.stringify(requestBody),
        });
        const scoreData = (await scoreResp.json()) as Record<string, unknown>;
        scoreRaw = scoreData;
        const sd = (scoreData as { data?: Record<string, unknown> })?.data;
        const raw = sd?.cibil_score ?? sd?.credit_score ?? sd?.score ?? null;
        if (raw != null && Number.isFinite(Number(raw))) scoreValue = Number(raw);
      } catch {
        // Score call failed — continue to PDF step anyway
      }
    }

    // ── Step 2: Full report PDF ───────────────────────────────────────────────
    if (!pdfCfg.configured) {
      await setDocFailed(docId, "CIBIL PDF endpoint is not configured. Add an API key in Admin → Development.");
      return;
    }
    const pdfResp = await fetch(pdfCfg.url, {
      method: pdfCfg.method,
      headers: pdfCfg.headers,
      body: pdfCfg.method === "GET" ? undefined : JSON.stringify(requestBody),
    });

    const contentType = pdfResp.headers.get("content-type") ?? "";
    let succeeded = false;

    if (contentType.includes("application/pdf") || contentType.includes("application/octet-stream")) {
      const buf = await pdfResp.arrayBuffer();
      const base64 = Buffer.from(buf).toString("base64");
      const fileName = `cibil_${applicant.pan}_${Date.now()}.pdf`;
      await setDocFetched(
        docId,
        { source: "surepass", scoreRaw, cibilScore: scoreValue },
        fileName,
        base64,
      );
      succeeded = true;
    } else {
      const pdfData = (await pdfResp.json()) as Record<string, unknown>;
      const success = pdfData?.success;
      const pd = pdfData?.data as Record<string, unknown> | undefined;
      const pdfLink = (pd?.credit_report_link ?? pd?.report_link) as string | undefined;

      if (scoreValue == null) {
        const raw = pd?.cibil_score ?? pd?.credit_score ?? pd?.score ?? null;
        if (raw != null && Number.isFinite(Number(raw))) scoreValue = Number(raw);
      }

      if (pdfLink) {
        try {
          const pdfBytes = await fetchSafeBinary(pdfLink);
          if (pdfBytes) {
            const base64 = pdfBytes.toString("base64");
            const fileName = `cibil_${applicant.pan}_${Date.now()}.pdf`;
            await setDocFetched(
              docId,
              { source: "surepass", scoreRaw, pdfLink, cibilScore: scoreValue, raw: pdfData },
              fileName,
              base64,
            );
            succeeded = true;
          } else if (!pdfResp.ok || success === false) {
            await setDocFailed(docId, JSON.stringify(pdfData));
          } else {
            await setDocFetched(docId, { scoreRaw, ...pdfData });
            succeeded = true;
          }
        } catch {
          await setDocFetched(docId, { scoreRaw, ...pdfData });
          succeeded = true;
        }
      } else if (!pdfResp.ok || success === false) {
        await setDocFailed(docId, JSON.stringify({ scoreRaw, pdfData }));
      } else {
        await setDocFetched(docId, { scoreRaw, ...pdfData });
        succeeded = true;
      }
    }

    if (succeeded) {
      await db
        .update(applicantsTable)
        .set({
          ...(scoreValue != null ? { cibilScore: scoreValue } : {}),
          cibilStatus: "fetched",
          docsLastFetchedAt: new Date(),
        })
        .where(eq(applicantsTable.id, applicant.id));
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await setDocFailed(docId, message);
  }
}

/**
 * Runs the Surepass PAN comprehensive check in the background and persists the result.
 * Fails cleanly if `SUREPASS_TOKEN` is not configured.
 */
export async function runPanFetch(
  applicant: ApplicantForKyc,
  docId: number,
): Promise<void> {
  const panCfg = await resolveApiEndpoint("surepass_pan");
  if (!panCfg.configured) {
    await setDocFailed(docId, "PAN verification service is not configured. Add an API key in Admin → Development or set SUREPASS_TOKEN.");
    return;
  }

  try {
    const response = await fetch(panCfg.url, {
      method: panCfg.method,
      headers: panCfg.headers,
      body: panCfg.method === "GET"
        ? undefined
        : JSON.stringify({
            id_number: applicant.pan,
            masked_aadhaar_variant: "v2",
          }),
    });

    const data = (await response.json()) as Record<string, unknown>;
    const success = data?.success;

    if (!response.ok || success === false) {
      await setDocFailed(docId, JSON.stringify(data));
    } else {
      await setDocFetched(docId, data);
      await db
        .update(applicantsTable)
        .set({
          panVerified: true,
          docsLastFetchedAt: new Date(),
        })
        .where(eq(applicantsTable.id, applicant.id));
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    await setDocFailed(docId, message);
  }
}

/**
 * Initiates real CIBIL + PAN verification jobs for an applicant.
 * Ensures `mca_data` and `bank_statement` rows exist only in `pending` state
 * (they require a CIN or Account Aggregator consent flow respectively).
 */
export async function triggerCibilAndPanFetch(
  applicant: ApplicantForKyc,
  gender?: Gender,
): Promise<string[]> {
  const cibilDoc = await getOrCreateDoc(applicant.id, "cibil_report");
  const panDoc = await getOrCreateDoc(applicant.id, "pan_verification");

  await setDocFetching(cibilDoc.id);
  await setDocFetching(panDoc.id);

  // Create placeholder rows for consent/CIN-gated docs without fabricating data
  await getOrCreateDoc(applicant.id, "mca_data");
  await getOrCreateDoc(applicant.id, "bank_statement");

  void runCibilFetch(applicant, cibilDoc.id, gender);
  void runPanFetch(applicant, panDoc.id);

  return ["cibil_report", "pan_verification"];
}

/**
 * Polls Surepass for a single MCA order status snapshot and, when terminal,
 * persists the final result (including downloading the ZIP archive if ready).
 */
export async function persistMcaOrderSnapshot(
  docId: number,
  applicantId: number,
  clientId: string,
  cinNumber: string,
  statusData: Record<string, any>,
): Promise<string> {
  const sd = statusData?.data ?? {};
  const orderStatus: string = sd.status ?? statusData?.status ?? "unknown";
  const zipUrl: string | undefined = sd.zip?.zip_url;
  const entityName: string | undefined = sd.entity_name;
  const totalDocs: number = sd.total_documents ?? 0;

  if (orderStatus !== "completed" && orderStatus !== "failed" && orderStatus !== "error") {
    return orderStatus;
  }

  const finalData: Record<string, unknown> = {
    stage: "completed",
    clientId,
    cinNumber,
    orderStatus,
    entityName,
    totalDocuments: totalDocs,
    completedDocuments: sd.completed_documents ?? 0,
    documents: sd.documents ?? [],
    zipUrl,
    rawStatus: statusData,
  };

  if (orderStatus === "completed") {
    if (zipUrl) {
      try {
        const zipBytes = await fetchSafeBinary(zipUrl);
        if (zipBytes) {
          const base64 = zipBytes.toString("base64");
          const fileName = `mca_${cinNumber}_${Date.now()}.zip`;
          await setDocFetched(docId, finalData, fileName, base64);
        } else {
          await setDocFetched(docId, finalData);
        }
      } catch {
        await setDocFetched(docId, finalData);
      }
    } else {
      await setDocFetched(docId, finalData);
    }

    await db
      .update(applicantsTable)
      .set({
        mcaVerified: true,
        docsLastFetchedAt: new Date(),
      })
      .where(eq(applicantsTable.id, applicantId));
  } else {
    await db
      .update(documentsTable)
      .set({
        status: "failed",
        data: finalData,
      })
      .where(eq(documentsTable.id, docId));
  }

  return orderStatus;
}
