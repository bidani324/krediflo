/**
 * @fileoverview Core loan processing routes for the DhanSync API server.
 *
 * This is the largest route module and covers the full loan lifecycle plus
 * several ancillary features:
 *
 *   Loan CRUD (user + admin):
 *     POST   /api/loans                       — create a new loan application
 *     GET    /api/loans                       — list loans (user: own; admin: filtered)
 *     GET    /api/loans/:id                   — get loan with applicants + documents
 *     PATCH  /api/loans/:id                   — update loan fields
 *     PATCH  /api/loans/:id/status            — admin-only status transition
 *     DELETE /api/loans/:id                   — delete a draft loan
 *
 *   Applicant management:
 *     POST   /api/loans/:id/applicants        — add a co-applicant
 *     GET    /api/loans/:id/applicants/:aid   — get applicant detail
 *     PATCH  /api/loans/:id/applicants/:aid   — update applicant fields
 *     DELETE /api/loans/:id/applicants/:aid   — remove a co-applicant
 *
 *   Document vault:
 *     GET    /api/loans/:id/applicants/:aid/documents — list fetched documents
 *
 *   Admin dashboard & reporting:
 *     GET    /api/admin/dashboard             — headline stats
 *     GET    /api/admin/loans                 — paginated loan list with filters
 *     POST   /api/admin/loans                 — manually create a loan application
 *     GET    /api/admin/loans/:id/export      — export loan package as XLSX
 *
 *   Financial calculators (public, no auth):
 *     POST   /api/loans/calculate-emi         — monthly EMI calculation
 *     POST   /api/loans/calculate-bt          — balance transfer savings
 *
 * @see lib/db/src/schema/loans.ts      — loansTable schema and enums
 * @see lib/db/src/schema/applicants.ts — applicantsTable schema
 * @see lib/api-spec/openapi.yaml       — OpenAPI contract for all endpoints
 */

import { Router, type IRouter, type Request, type Response } from "express";
import ExcelJS from "exceljs";
import { requireUser, requireAdmin, requireUserOrAdmin } from "../middleware/auth";
import { assertLoanAccess, assertApplicantAccess } from "../middleware/ownership";
import { customerDocumentData } from "../lib/customer-document-data";
import { triggerCibilAndPanFetch } from "../lib/surepass";
import { logger } from "../lib/logger";
import { safeExcelCell } from "../lib/safe-excel";
import { setDownloadHeaders } from "../lib/safe-fetch";
import { eq, desc, ilike, or, and, count, sum, inArray, gte, lt } from "drizzle-orm";
import { db, loansTable, applicantsTable, documentsTable, loanUploadsTable } from "@workspace/db";
import {
  ListLoansQueryParams,
  ListLoansResponse,
  CreateLoanBody,
  GetLoanParams,
  GetLoanResponse,
  UpdateLoanParams,
  UpdateLoanBody,
  UpdateLoanResponse,
  UpdateLoanStatusParams,
  UpdateLoanStatusBody,
  UpdateLoanStatusResponse,
  AddApplicantParams,
  AddApplicantBody,
  GetApplicantParams,
  GetApplicantResponse,
  UpdateApplicantParams,
  UpdateApplicantBody,
  UpdateApplicantResponse,
  DeleteApplicantParams,
  FetchApplicantDocsParams,
  FetchApplicantDocsResponse,
  GetApplicantDocumentsParams,
  GetApplicantDocumentsResponse,
  ExportLoanPackageParams,
  ExportLoanPackageResponse,
  GetAdminDashboardResponse,
  AdminListLoansQueryParams,
  AdminListLoansResponse,
  AdminCreateApplicationBody,
  GetStatsOverviewResponse,
  GetLoanTypeStatsResponse,
  GetRecentActivityQueryParams,
  GetRecentActivityResponse,
  CalculateEmiBody,
  CalculateEmiResponse,
  CalculateBalanceTransferBody,
  CalculateBalanceTransferResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

/**
 * @description Safely parses a route parameter to an integer.
 *   Express route params can theoretically be string arrays when using
 *   certain router configurations — this normalises both cases.
 *
 * @param {string | string[]} rawId - Raw `:id` parameter from `req.params`.
 * @returns {number} Parsed integer (may be `NaN` — callers must validate).
 */
function parseId(rawId: string | string[]): number {
  const raw = Array.isArray(rawId) ? rawId[0] : rawId;
  return parseInt(raw, 10);
}

/**
 * @description Coerces Drizzle's numeric column values from string to `number`.
 *
 * PostgreSQL `NUMERIC` / `DECIMAL` columns are returned as strings by the
 * `pg` driver to preserve precision beyond JavaScript's 64-bit float limits.
 * For loan amounts and rates the precision loss is acceptable, so we coerce
 * them here so API consumers receive proper JSON numbers.
 *
 * @param {typeof loansTable.$inferSelect} loan - Raw loan row from Drizzle.
 * @returns Loan record with numeric fields coerced to `number | null`.
 */
function formatLoan(loan: typeof loansTable.$inferSelect) {
  return {
    ...loan,
    loanAmount: parseFloat(loan.loanAmount as unknown as string),
    interestRate: loan.interestRate
      ? parseFloat(loan.interestRate as unknown as string)
      : null,
    propertyValue: loan.propertyValue
      ? parseFloat(loan.propertyValue as unknown as string)
      : null,
    annualIncome: loan.annualIncome
      ? parseFloat(loan.annualIncome as unknown as string)
      : null,
  };
}

/**
 * @description Fetches a loan record with all its related applicants, documents,
 *   and uploads in a single composed query sequence.
 *
 * Used by both user-facing (`GET /api/loans/:id`) and admin-facing
 * (`GET /api/admin/loans/:id`) endpoints.  Returns `null` if the loan does not
 * exist so callers can respond with 404 cleanly.
 *
 * Document records intentionally omit `fileData` (the raw base64 PDF) from this
 * response to keep the payload size manageable — a `hasFile` boolean flag is
 * included instead.  The full PDF is available via a dedicated download endpoint.
 *
 * @param {number} loanId - The loan ID to resolve.
 * @returns {Promise<LoanWithRelations | null>} Composed loan object, or `null` if not found.
 */
/**
 * Data minimization: document `data` holds raw vendor verification payloads
 * (credit reports, bank data). Only admin sessions may see it; customer
 * responses carry document metadata/status only.
 */
async function getLoanWithApplicants(loanId: number, includeDocData = false) {
  const loan = await db
    .select()
    .from(loansTable)
    .where(eq(loansTable.id, loanId))
    .then((r) => r[0]);

  if (!loan) return null;

  const applicants = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.loanId, loanId))
    .orderBy(applicantsTable.createdAt);

  const applicantIds = applicants.map((a) => a.id);

  let documents: Array<{
    id: number;
    applicantId: number;
    docType: string;
    status: string;
    data: unknown;
    fileName: string | null;
    hasFile: boolean;
    fetchedAt: Date | null;
  }> = [];

  if (applicantIds.length > 0) {
    const rawDocs = await db
      .select({
        id: documentsTable.id,
        applicantId: documentsTable.applicantId,
        docType: documentsTable.docType,
        status: documentsTable.status,
        data: documentsTable.data,
        fileName: documentsTable.fileName,
        fileData: documentsTable.fileData,
        fetchedAt: documentsTable.fetchedAt,
      })
      .from(documentsTable)
      .where(inArray(documentsTable.applicantId, applicantIds));

    documents = rawDocs.map((d) => ({
      id: d.id,
      applicantId: d.applicantId,
      docType: d.docType,
      status: d.status,
      data: includeDocData ? d.data : customerDocumentData(d.docType, d.data),
      fileName: d.fileName,
      hasFile: !!d.fileData || (d.docType === "bsa_analysis" && (d.data as Record<string, unknown> | null)?.source === "in_house"),
      fetchedAt: d.fetchedAt,
    }));
  }

  const uploads = await db
    .select({
      id: loanUploadsTable.id,
      loanId: loanUploadsTable.loanId,
      docLabel: loanUploadsTable.docLabel,
      fileName: loanUploadsTable.fileName,
      mimeType: loanUploadsTable.mimeType,
      fileSize: loanUploadsTable.fileSize,
      uploadedByUserId: loanUploadsTable.uploadedByUserId,
      uploadedAt: loanUploadsTable.uploadedAt,
    })
    .from(loanUploadsTable)
    .where(eq(loanUploadsTable.loanId, loanId))
    .orderBy(loanUploadsTable.uploadedAt);

  const safeApplicants = includeDocData
    ? applicants
    : applicants.map((a) => ({ ...a, pan: maskPan(a.pan) }));

  return {
    ...formatLoan(loan),
    applicants: safeApplicants,
    documents,
    uploads,
  };
}

function maskPan(pan: string): string {
  return pan.slice(0, 5).replace(/./g, "X") + pan.slice(5);
}

router.get("/loans", requireUserOrAdmin, async (req, res): Promise<void> => {
  const parsed = ListLoansQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { status, loanType, page, limit } = parsed.data;
  const safePage = Math.max(1, page ?? 1);
  const safeLimit = Math.min(100, Math.max(1, limit ?? 20));
  const offset = (safePage - 1) * safeLimit;

  let query = db.select().from(loansTable).$dynamic();
  const conditions = [];
  // Non-admin sessions may only list their own loans.
  if (!req.session.adminId) {
    conditions.push(eq(loansTable.userId, req.session.userId!));
  }
  if (status) conditions.push(eq(loansTable.status, status as any));
  if (loanType) conditions.push(eq(loansTable.loanType, loanType as any));
  if (conditions.length > 0) {
    query = query.where(and(...conditions));
  }

  const loans = await query
    .orderBy(desc(loansTable.createdAt))
    .limit(safeLimit)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count() })
    .from(loansTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  res.json(
    ListLoansResponse.parse({
      loans: loans.map(formatLoan),
      total,
      page: safePage,
      limit: safeLimit,
    })
  );
});

router.post("/loans", requireUser, async (req, res): Promise<void> => {
  const parsed = CreateLoanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { primaryApplicant, ...loanData } = parsed.data;
  if (!Number.isFinite(loanData.loanAmount) || loanData.loanAmount <= 0 || !Number.isFinite(loanData.tenure) || loanData.tenure <= 0) {
    res.status(400).json({ error: "Loan amount and tenure must be positive numbers" });
    return;
  }
  const normalizedPan = primaryApplicant.pan.trim().toUpperCase();
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalizedPan)) {
    res.status(400).json({ error: "Invalid PAN format" });
    return;
  }
  if (!/^[6-9]\d{9}$/.test(primaryApplicant.mobile.trim())) {
    res.status(400).json({ error: "Invalid Indian mobile number" });
    return;
  }

  const [loan] = await db
    .insert(loansTable)
    .values({
      ...loanData,
      userId: req.session.userId!,
      loanAmount: String(loanData.loanAmount),
      interestRate: loanData.interestRate ? String(loanData.interestRate) : null,
    })
    .returning();

  await db.insert(applicantsTable).values({
    loanId: loan.id,
    applicantType: "primary",
    firstName: primaryApplicant.firstName.trim(),
    lastName: primaryApplicant.lastName.trim(),
    email: primaryApplicant.email.trim(),
    mobile: primaryApplicant.mobile.trim(),
    pan: normalizedPan,
    dateOfBirth: primaryApplicant.dateOfBirth,
    address: primaryApplicant.address,
  });

  res.status(201).json(formatLoan(loan));
});

router.get("/loans/my", async (req, res): Promise<void> => {
  if (!req.session.userId) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const loans = await db
    .select()
    .from(loansTable)
    .where(eq(loansTable.userId, req.session.userId))
    .orderBy(desc(loansTable.createdAt));

  const loansWithApplicants = await Promise.all(
    loans.map(async (loan) => {
      const applicants = await db
        .select()
        .from(applicantsTable)
        .where(eq(applicantsTable.loanId, loan.id))
        .orderBy(applicantsTable.createdAt);
      return {
        ...formatLoan(loan),
        applicants: applicants.map((a) => ({ ...a, pan: maskPan(a.pan) })),
      };
    })
  );

  res.json({ loans: loansWithApplicants, total: loansWithApplicants.length });
});

router.get("/loans/:id", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = GetLoanParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertLoanAccess(req, res, params.data.id))) return;

  const result = await getLoanWithApplicants(params.data.id, !!req.session.adminId);
  if (!result) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  // Parse schema-validated fields, then attach documents + uploads (not in spec)
  const parsed = GetLoanResponse.parse(result);
  res.json({ ...parsed, documents: result.documents ?? [], uploads: result.uploads ?? [] });
});

router.patch("/loans/:id", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = UpdateLoanParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertLoanAccess(req, res, params.data.id))) return;

  const parsed = UpdateLoanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v !== undefined) updateData[k] = typeof v === "number" ? String(v) : v;
  }
  if (parsed.data.loanAmount !== undefined && (!Number.isFinite(parsed.data.loanAmount) || parsed.data.loanAmount <= 0)) {
    res.status(400).json({ error: "Loan amount must be positive" });
    return;
  }
  if (parsed.data.tenure !== undefined && (!Number.isFinite(parsed.data.tenure) || parsed.data.tenure <= 0)) {
    res.status(400).json({ error: "Tenure must be positive" });
    return;
  }

  const [loan] = await db
    .update(loansTable)
    .set(updateData as any)
    .where(eq(loansTable.id, params.data.id))
    .returning();

  if (!loan) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  res.json(UpdateLoanResponse.parse(formatLoan(loan)));
});

router.patch("/loans/:id/status", requireAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = UpdateLoanStatusParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLoanStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [loan] = await db
    .update(loansTable)
    .set({ status: parsed.data.status as any })
    .where(eq(loansTable.id, params.data.id))
    .returning();

  if (!loan) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  res.json(UpdateLoanStatusResponse.parse(formatLoan(loan)));
});

router.post("/loans/:id/applicants", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = AddApplicantParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertLoanAccess(req, res, params.data.id))) return;

  const parsed = AddApplicantBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [loan] = await db
    .select()
    .from(loansTable)
    .where(eq(loansTable.id, params.data.id));

  if (!loan) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  const [applicant] = await db
    .insert(applicantsTable)
    .values({
      loanId: params.data.id,
      applicantType: parsed.data.applicantType as any,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      mobile: parsed.data.mobile,
      pan: parsed.data.pan,
      dateOfBirth: parsed.data.dateOfBirth,
      address: parsed.data.address,
    })
    .returning();

  res.status(201).json(req.session.adminId ? applicant : { ...applicant, pan: maskPan(applicant.pan) });
});

router.get("/applicants/:id", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = GetApplicantParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertApplicantAccess(req, res, params.data.id))) return;

  const [applicant] = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.id, params.data.id));

  if (!applicant) {
    res.status(404).json({ error: "Applicant not found" });
    return;
  }

  const safeApplicant = req.session.adminId ? applicant : { ...applicant, pan: maskPan(applicant.pan) };
  res.json(GetApplicantResponse.parse(safeApplicant));
});

router.patch("/applicants/:id", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = UpdateApplicantParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertApplicantAccess(req, res, params.data.id))) return;

  const parsed = UpdateApplicantBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [applicant] = await db
    .update(applicantsTable)
    .set(parsed.data)
    .where(eq(applicantsTable.id, params.data.id))
    .returning();

  if (!applicant) {
    res.status(404).json({ error: "Applicant not found" });
    return;
  }

  const safeApplicant = req.session.adminId ? applicant : { ...applicant, pan: maskPan(applicant.pan) };
  res.json(UpdateApplicantResponse.parse(safeApplicant));
});

router.delete("/applicants/:id", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = DeleteApplicantParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertApplicantAccess(req, res, params.data.id))) return;

  const [applicant] = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.id, params.data.id));

  if (!applicant) {
    res.status(404).json({ error: "Applicant not found" });
    return;
  }

  if (applicant.applicantType === "primary") {
    res.status(400).json({ error: "Cannot delete primary applicant" });
    return;
  }

  await db
    .delete(applicantsTable)
    .where(eq(applicantsTable.id, params.data.id));

  res.sendStatus(204);
});

router.post("/applicants/:id/fetch-docs", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = FetchApplicantDocsParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertApplicantAccess(req, res, params.data.id))) return;

  const [applicant] = await db
    .select()
    .from(applicantsTable)
    .where(eq(applicantsTable.id, params.data.id));

  if (!applicant) {
    res.status(404).json({ error: "Applicant not found" });
    return;
  }

  const docsTriggered = await triggerCibilAndPanFetch(applicant);

  res.json(
    FetchApplicantDocsResponse.parse({
      success: true,
      message:
        "CIBIL and PAN verification initiated. MCA requires a CIN and bank statements require Account Aggregator consent.",
      docsTriggered,
    })
  );
});

router.get("/applicants/:id/documents", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = GetApplicantDocumentsParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertApplicantAccess(req, res, params.data.id))) return;

  const docs = await db
    .select({
      id: documentsTable.id,
      applicantId: documentsTable.applicantId,
      docType: documentsTable.docType,
      status: documentsTable.status,
      data: documentsTable.data,
      fetchedAt: documentsTable.fetchedAt,
      createdAt: documentsTable.createdAt,
    })
    .from(documentsTable)
    .where(eq(documentsTable.applicantId, params.data.id))
    .orderBy(documentsTable.createdAt);

  // Data minimization: raw vendor payloads (document `data`) are admin-only;
  // customers may still read their own in-house BSA report.
  const projected = req.session.adminId
    ? docs
    : docs.map((d) => ({ ...d, data: customerDocumentData(d.docType, d.data) }));

  res.json(GetApplicantDocumentsResponse.parse(projected));
});

router.get("/loans/:id/export", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = ExportLoanPackageParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertLoanAccess(req, res, params.data.id))) return;

  const loan = await getLoanWithApplicants(params.data.id, !!req.session.adminId);
  if (!loan) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  res.json(
    ExportLoanPackageResponse.parse({
      success: true,
      message: `Bank-ready package for loan #${params.data.id} prepared. Contains ${loan.applicants.length} applicant(s) with ${loan.documents.length} document record(s) and ${loan.uploads.length} upload(s).`,
      exportUrl: `/api/loans/${params.data.id}/export/download`,
      exportedAt: new Date().toISOString(),
    })
  );
});

router.get("/loans/:id/export/download", requireUserOrAdmin, async (req, res): Promise<void> => {
  const id = parseId(req.params.id);
  const params = ExportLoanPackageParams.safeParse({ id });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!(await assertLoanAccess(req, res, params.data.id))) return;

  const isAdmin = !!req.session.adminId;
  const loan = await getLoanWithApplicants(params.data.id, isAdmin);
  if (!loan) {
    res.status(404).json({ error: "Loan not found" });
    return;
  }

  const wb = new ExcelJS.Workbook();
  wb.creator = "Krediflo";

  const summary = wb.addWorksheet("Loan Summary");
  summary.columns = [{ header: "Field", key: "field", width: 24 }, { header: "Value", key: "value", width: 42 }];
  summary.addRows([
    { field: "Loan ID", value: `KF-${String(loan.id).padStart(5, "0")}` },
    { field: "Loan Type", value: loan.loanType.toUpperCase() },
    { field: "Status", value: loan.status },
    { field: "Loan Amount (INR)", value: loan.loanAmount },
    { field: "Tenure (months)", value: loan.tenure },
    { field: "Interest Rate (%)", value: loan.interestRate ?? "" },
    { field: "Purpose", value: safeExcelCell(loan.purpose) },
    { field: "Property Value (INR)", value: loan.propertyValue ?? "" },
    { field: "Property Address", value: safeExcelCell(loan.propertyAddress) },
    { field: "Annual Income (INR)", value: loan.annualIncome ?? "" },
    { field: "Employment Type", value: safeExcelCell(loan.employmentType) },
    { field: "Company Name", value: safeExcelCell(loan.companyName) },
    { field: "Notes", value: safeExcelCell(loan.notes) },
    { field: "Created At", value: loan.createdAt.toISOString() },
    { field: "Updated At", value: loan.updatedAt.toISOString() },
  ]);

  const applicantsSheet = wb.addWorksheet("Applicants");
  applicantsSheet.columns = [
    { header: "ID", key: "id", width: 8 },
    { header: "Type", key: "applicantType", width: 14 },
    { header: "Name", key: "name", width: 26 },
    { header: "Email", key: "email", width: 28 },
    { header: "Mobile", key: "mobile", width: 16 },
    { header: "PAN", key: "pan", width: 16 },
    { header: "DOB", key: "dateOfBirth", width: 14 },
    { header: "CIBIL Score", key: "cibilScore", width: 12 },
    { header: "CIBIL Status", key: "cibilStatus", width: 14 },
    { header: "PAN Verified", key: "panVerified", width: 14 },
    { header: "MCA Verified", key: "mcaVerified", width: 14 },
    { header: "Bank Status", key: "bankStatementsStatus", width: 16 },
  ];
  for (const a of loan.applicants) {
    applicantsSheet.addRow({
      id: a.id,
      applicantType: a.applicantType,
      name: safeExcelCell(`${a.firstName} ${a.lastName}`.trim()),
      email: safeExcelCell(a.email),
      mobile: safeExcelCell(a.mobile),
      pan: isAdmin ? a.pan : maskPan(a.pan),
      dateOfBirth: safeExcelCell(a.dateOfBirth),
      cibilScore: a.cibilScore ?? "",
      cibilStatus: safeExcelCell(a.cibilStatus),
      panVerified: a.panVerified ? "Yes" : "No",
      mcaVerified: a.mcaVerified ? "Yes" : "No",
      bankStatementsStatus: safeExcelCell(a.bankStatementsStatus),
    });
  }

  const docsSheet = wb.addWorksheet("Documents");
  docsSheet.columns = [
    { header: "ID", key: "id", width: 8 },
    { header: "Applicant ID", key: "applicantId", width: 14 },
    { header: "Document Type", key: "docType", width: 20 },
    { header: "Status", key: "status", width: 14 },
    { header: "File Name", key: "fileName", width: 32 },
    { header: "Has File", key: "hasFile", width: 10 },
    { header: "Fetched At", key: "fetchedAt", width: 24 },
  ];
  for (const d of loan.documents) {
    docsSheet.addRow({
      id: d.id,
      applicantId: d.applicantId,
      docType: d.docType,
      status: d.status,
      fileName: safeExcelCell(d.fileName),
      hasFile: d.hasFile ? "Yes" : "No",
      fetchedAt: d.fetchedAt ? d.fetchedAt.toISOString() : "",
    });
  }

  const uploadsSheet = wb.addWorksheet("Uploads");
  uploadsSheet.columns = [
    { header: "ID", key: "id", width: 8 },
    { header: "Label", key: "docLabel", width: 22 },
    { header: "File Name", key: "fileName", width: 32 },
    { header: "MIME Type", key: "mimeType", width: 28 },
    { header: "Size (bytes)", key: "fileSize", width: 14 },
    { header: "Uploaded At", key: "uploadedAt", width: 24 },
  ];
  for (const u of loan.uploads) {
    uploadsSheet.addRow({
      id: u.id,
      docLabel: safeExcelCell(u.docLabel),
      fileName: safeExcelCell(u.fileName),
      mimeType: safeExcelCell(u.mimeType),
      fileSize: u.fileSize,
      uploadedAt: u.uploadedAt.toISOString(),
    });
  }

  for (const sheet of [summary, applicantsSheet, docsSheet, uploadsSheet]) {
    sheet.views = [{ state: "frozen", ySplit: 1 }];
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0C1830" } };
  }

  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  const fileName = `krediflo_loan_${loan.id}_package.xlsx`;
  setDownloadHeaders(
    res,
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    fileName,
    { contentLength: buffer.length },
  );
  res.send(buffer);
});

router.get("/admin/dashboard", requireAdmin, async (_req, res): Promise<void> => {
  const loans = await db
    .select()
    .from(loansTable)
    .orderBy(desc(loansTable.createdAt))
    .limit(5);

  const [totals] = await db
    .select({ total: count(), totalValue: sum(loansTable.loanAmount) })
    .from(loansTable);

  const [active] = await db
    .select({ cnt: count() })
    .from(loansTable)
    .where(
      or(
        eq(loansTable.status, "submitted"),
        eq(loansTable.status, "docs_procured"),
        eq(loansTable.status, "under_review")
      )
    );

  const [approved] = await db
    .select({ cnt: count() })
    .from(loansTable)
    .where(eq(loansTable.status, "approved"));

  const [pendingDocs] = await db
    .select({ cnt: count() })
    .from(loansTable)
    .where(eq(loansTable.status, "draft"));

  const statusRows = await db
    .select({ status: loansTable.status, count: count() })
    .from(loansTable)
    .groupBy(loansTable.status);

  res.json(
    GetAdminDashboardResponse.parse({
      totalApplications: totals.total,
      activeApplications: active.cnt,
      totalLoanValue: parseFloat(totals.totalValue ?? "0"),
      approvedCount: approved.cnt,
      pendingDocsCount: pendingDocs.cnt,
      recentApplications: loans.map(formatLoan),
      statusBreakdown: statusRows.map((r) => ({
        status: r.status,
        count: r.count,
      })),
    })
  );
});

router.get("/admin/loans", requireAdmin, async (req, res): Promise<void> => {
  const parsed = AdminListLoansQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status, search, page, limit } = parsed.data;
  const safePage = Math.max(1, page ?? 1);
  const safeLimit = Math.min(100, Math.max(1, limit ?? 20));
  const offset = (safePage - 1) * safeLimit;
  const conditions = [];

  if (status) conditions.push(eq(loansTable.status, status as any));

  if (search) {
    const matchingApplicants = await db
      .select({ loanId: applicantsTable.loanId })
      .from(applicantsTable)
      .where(
        or(
          ilike(applicantsTable.firstName, `%${search}%`),
          ilike(applicantsTable.lastName, `%${search}%`),
          ilike(applicantsTable.email, `%${search}%`),
          ilike(applicantsTable.mobile, `%${search}%`)
        )
      );

    const uniqueLoanIds = [...new Set(matchingApplicants.map((a) => a.loanId))];
    if (uniqueLoanIds.length === 0) {
      res.json(
        AdminListLoansResponse.parse({ loans: [], total: 0, page: safePage, limit: safeLimit })
      );
      return;
    }

    conditions.push(inArray(loansTable.id, uniqueLoanIds));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const loans = await db
    .select()
    .from(loansTable)
    .where(whereClause)
    .orderBy(desc(loansTable.createdAt))
    .limit(safeLimit)
    .offset(offset);

  const [{ cnt: total }] = await db
    .select({ cnt: count() })
    .from(loansTable)
    .where(whereClause);

  const loansWithApplicants = await Promise.all(
    loans.map(async (loan) => {
      const applicants = await db
        .select()
        .from(applicantsTable)
        .where(eq(applicantsTable.loanId, loan.id))
        .orderBy(applicantsTable.createdAt);
      return { ...formatLoan(loan), applicants };
    })
  );

  res.json(
    AdminListLoansResponse.parse({
      loans: loansWithApplicants,
      total,
      page: safePage,
      limit: safeLimit,
    })
  );
});

router.post("/admin/create-application", requireAdmin, async (req, res): Promise<void> => {
  const parsed = AdminCreateApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { primaryApplicant, fetchDocs, ...loanData } = parsed.data;

  const [loan] = await db
    .insert(loansTable)
    .values({
      ...loanData,
      loanAmount: String(loanData.loanAmount),
      status: "submitted",
    })
    .returning();

  const [applicant] = await db
    .insert(applicantsTable)
    .values({
      loanId: loan.id,
      applicantType: "primary",
      firstName: primaryApplicant.firstName,
      lastName: primaryApplicant.lastName,
      email: primaryApplicant.email,
      mobile: primaryApplicant.mobile,
      pan: primaryApplicant.pan,
      dateOfBirth: primaryApplicant.dateOfBirth,
      address: primaryApplicant.address,
    })
    .returning();

  if (fetchDocs) {
    void triggerCibilAndPanFetch(applicant).catch((err) => {
      logger.error({ err, applicantId: applicant.id }, "Failed to trigger initial document fetch");
    });
  }

  res.status(201).json({
    ...formatLoan(loan),
    applicants: [applicant],
  });
});

router.get("/stats/overview", requireAdmin, async (_req, res): Promise<void> => {
  const now = new Date();
  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const prevMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

  const [[totals], [approved], [docsComplete], [currentMonth], [prevMonth]] = await Promise.all([
    db.select({ total: count(), totalValue: sum(loansTable.loanAmount) }).from(loansTable),
    db.select({ cnt: count() }).from(loansTable).where(eq(loansTable.status, "approved")),
    db
      .select({ cnt: count() })
      .from(loansTable)
      .where(
        or(
          eq(loansTable.status, "docs_procured"),
          eq(loansTable.status, "under_review"),
          eq(loansTable.status, "sent_to_bank"),
          eq(loansTable.status, "approved")
        )
      ),
    db
      .select({ cnt: count() })
      .from(loansTable)
      .where(gte(loansTable.createdAt, currentMonthStart)),
    db
      .select({ cnt: count() })
      .from(loansTable)
      .where(and(gte(loansTable.createdAt, prevMonthStart), lt(loansTable.createdAt, currentMonthStart))),
  ]);

  const totalLoans = totals.total || 0;
  const totalValue = parseFloat(totals.totalValue ?? "0");
  const currCnt = currentMonth.cnt || 0;
  const prevCnt = prevMonth.cnt || 0;
  const monthlyGrowth =
    prevCnt === 0
      ? currCnt > 0 ? 100 : 0
      : Math.round(((currCnt - prevCnt) / prevCnt) * 1000) / 10;

  res.json(
    GetStatsOverviewResponse.parse({
      totalLoans,
      totalValue,
      averageLoanAmount: totalLoans > 0 ? totalValue / totalLoans : 0,
      approvalRate: totalLoans > 0 ? (approved.cnt / totalLoans) * 100 : 0,
      monthlyGrowth,
      docsCompletionRate: totalLoans > 0 ? (docsComplete.cnt / totalLoans) * 100 : 0,
    })
  );
});

router.get("/stats/loan-types", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      loanType: loansTable.loanType,
      count: count(),
      totalValue: sum(loansTable.loanAmount),
    })
    .from(loansTable)
    .groupBy(loansTable.loanType);

  const total = rows.reduce((acc, r) => acc + r.count, 0);

  const result = rows.map((r) => ({
    loanType: r.loanType,
    count: r.count,
    totalValue: parseFloat(r.totalValue ?? "0"),
    percentage: total > 0 ? (r.count / total) * 100 : 0,
  }));

  res.json(GetLoanTypeStatsResponse.parse(result));
});

router.get("/stats/recent-activity", requireAdmin, async (req, res): Promise<void> => {
  const parsed = GetRecentActivityQueryParams.safeParse(req.query);
  const limit = parsed.success ? (parsed.data.limit ?? 10) : 10;

  const recentLoans = await db
    .select()
    .from(loansTable)
    .orderBy(desc(loansTable.createdAt))
    .limit(limit);

  const activities = await Promise.all(
    recentLoans.map(async (loan, i) => {
      const [primaryApplicant] = await db
        .select()
        .from(applicantsTable)
        .where(
          and(
            eq(applicantsTable.loanId, loan.id),
            eq(applicantsTable.applicantType, "primary")
          )
        );

      return {
        id: i + 1,
        loanId: loan.id,
        applicantName: primaryApplicant
          ? `${primaryApplicant.firstName} ${primaryApplicant.lastName}`
          : "Unknown",
        loanType: loan.loanType,
        action: getActionForStatus(loan.status),
        status: loan.status,
        amount: parseFloat(loan.loanAmount as unknown as string),
        timestamp: loan.updatedAt.toISOString(),
      };
    })
  );

  res.json(GetRecentActivityResponse.parse(activities));
});

function getActionForStatus(status: string): string {
  const map: Record<string, string> = {
    draft: "Application created",
    submitted: "Application submitted",
    docs_procured: "Documents procured",
    under_review: "Under review",
    sent_to_bank: "Sent to bank",
    approved: "Loan approved",
    rejected: "Application rejected",
  };
  return map[status] ?? "Status updated";
}

router.post("/calculators/emi", async (req, res): Promise<void> => {
  const parsed = CalculateEmiBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { principal, interestRate, tenureMonths } = parsed.data;
  const monthlyRate = interestRate / 12 / 100;

  let emi: number;
  if (monthlyRate === 0) {
    emi = principal / tenureMonths;
  } else {
    emi =
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
      (Math.pow(1 + monthlyRate, tenureMonths) - 1);
  }

  const totalPayable = emi * tenureMonths;
  const totalInterest = totalPayable - principal;

  const schedule = [];
  let balance = principal;

  for (let month = 1; month <= Math.min(tenureMonths, 12); month++) {
    const interest = balance * monthlyRate;
    const principalPaid = emi - interest;
    balance -= principalPaid;
    schedule.push({
      month,
      payment: Math.round(emi * 100) / 100,
      principal: Math.round(principalPaid * 100) / 100,
      interest: Math.round(interest * 100) / 100,
      balance: Math.max(0, Math.round(balance * 100) / 100),
    });
  }

  res.json(
    CalculateEmiResponse.parse({
      emi: Math.round(emi * 100) / 100,
      totalPayable: Math.round(totalPayable * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      principal,
      schedule,
    })
  );
});

router.post("/calculators/balance-transfer", async (req, res): Promise<void> => {
  const parsed = CalculateBalanceTransferBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { currentPrincipal, currentRate, newRate, remainingTenureMonths, processingFee } =
    parsed.data;

  const calcEmi = (p: number, rate: number, n: number) => {
    const r = rate / 12 / 100;
    if (r === 0) return p / n;
    return (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  };

  const currentEmi = calcEmi(currentPrincipal, currentRate, remainingTenureMonths);
  const newEmi = calcEmi(currentPrincipal, newRate, remainingTenureMonths);
  const currentTotalPayable = currentEmi * remainingTenureMonths;
  const newTotalPayable = newEmi * remainingTenureMonths;
  const savings = currentTotalPayable - newTotalPayable;
  const fees = processingFee ?? 0;
  const netSavings = savings - fees;
  const monthlySavings = currentEmi - newEmi;
  const breakEvenMonths = fees > 0 && monthlySavings > 0 ? Math.ceil(fees / monthlySavings) : 0;

  res.json(
    CalculateBalanceTransferResponse.parse({
      currentEmi: Math.round(currentEmi * 100) / 100,
      newEmi: Math.round(newEmi * 100) / 100,
      currentTotalPayable: Math.round(currentTotalPayable * 100) / 100,
      newTotalPayable: Math.round(newTotalPayable * 100) / 100,
      savings: Math.round(savings * 100) / 100,
      netSavingsAfterFees: Math.round(netSavings * 100) / 100,
      breakEvenMonths,
      worthTransferring: netSavings > 0,
    })
  );
});

export default router;
