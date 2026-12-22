/**
 * @fileoverview Additional document upload routes for the DhanSync API server.
 *
 * Manages physical file attachments at the loan level (separate from the
 * Surepass API-fetched documents stored in the `documents` table).
 *
 * All uploaded files are stored as base64 strings in the `loan_uploads.file_data`
 * TEXT column.  This approach trades storage efficiency for operational simplicity
 * — no external object storage dependency required.
 *
 * All routes are mounted directly on the root API router (no prefix) and resolve
 * to `/api/loans/:id/uploads/*`.
 *
 * Access control model:
 *   - A portal user may only upload to / delete from loans they own (`loan.userId === session.userId`).
 *   - An admin operator may read, upload, and delete from any loan.
 */

import { Router } from "express";
import { db } from "@workspace/db";
import { loanUploadsTable, loansTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { z } from "zod/v4";
import { requireUserOrAdmin } from "../middleware/auth";
import { MAX_FILE_BYTES } from "../config/constants";
import { setDownloadHeaders } from "../lib/safe-fetch";

const router = Router();

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

/* ─── Validation Schema ───────────────────────────────────────────────────── */

const uploadBodySchema = z.object({
  docLabel: z.string().trim().min(1).max(120),
  fileName: z.string().trim().min(1).max(255),
  fileData: z.string().min(1),
  mimeType: z.string().trim().min(1).max(100),
  fileSize: z.number().int().positive().max(MAX_FILE_BYTES),
});

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

/**
 * @description Resolves loan ownership for access-control checks.
 *   Admins can access any loan.  Users can only access loans they own.
 *
 * @param {number}          loanId  - The loan ID to look up.
 * @param {number|undefined} userId  - Session user ID (undefined for admins).
 * @param {number|undefined} adminId - Session admin ID (undefined for users).
 * @returns {Promise<typeof loansTable.$inferSelect | null>}
 *   The loan record if access is granted, or `null` if not found / denied.
 */
async function resolveLoanAccess(
  loanId:  number,
  userId:  number | undefined,
  adminId: number | undefined,
): Promise<typeof loansTable.$inferSelect | null> {
  const [loan] = await db
    .select()
    .from(loansTable)
    .where(eq(loansTable.id, loanId))
    .limit(1);

  if (!loan) return null;
  // Admins bypass ownership check
  if (adminId) return loan;
  // Users must own the loan
  if (userId && loan.userId === userId) return loan;
  return null;
}

function parsePositiveInt(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) return null;
  const num = Number(value);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/* ─── Routes ──────────────────────────────────────────────────────────────── */

/**
 * @description Lists all uploads for a loan (metadata only — no `fileData`).
 *   Results are ordered by upload timestamp ascending.
 *
 * @route   GET /api/loans/:id/uploads
 * @access  Protected — user (own loan) or admin (any loan).
 * @param   {string} params.id - Loan ID.
 * @returns {200} `{ uploads: UploadMetadata[] }` — array without `fileData`.
 * @throws  {400} Invalid loan ID.
 * @throws  {401} Not authenticated.
 * @throws  {404} Loan not found or access denied.
 */
router.get("/loans/:id/uploads", requireUserOrAdmin, async (req, res) => {
  const loanId = parsePositiveInt(req.params.id);
  if (!loanId) {
    res.status(400).json({ error: "Invalid loan id" });
    return;
  }
  const loan   = await resolveLoanAccess(loanId, req.session.userId, req.session.adminId);
  if (!loan) {
    res.status(404).json({ error: "Loan not found or access denied" });
    return;
  }

  const uploads = await db
    .select({
      id:              loanUploadsTable.id,
      loanId:          loanUploadsTable.loanId,
      docLabel:        loanUploadsTable.docLabel,
      fileName:        loanUploadsTable.fileName,
      mimeType:        loanUploadsTable.mimeType,
      fileSize:        loanUploadsTable.fileSize,
      uploadedByUserId:loanUploadsTable.uploadedByUserId,
      uploadedAt:      loanUploadsTable.uploadedAt,
    })
    .from(loanUploadsTable)
    .where(eq(loanUploadsTable.loanId, loanId))
    .orderBy(loanUploadsTable.uploadedAt);

  res.json({ uploads });
});

/**
 * @description Uploads a new file attachment to a loan.
 *   The file must be base64-encoded by the client before sending.
 *   Admins can upload to any loan; users can only upload to their own loans.
 *
 * @route   POST /api/loans/:id/uploads
 * @access  Protected — user (own loan) or admin (any loan).
 * @param   {string} params.id         - Loan ID.
 * @param   {string} body.docLabel     - Category label.
 * @param   {string} body.fileName     - Original filename.
 * @param   {string} body.fileData     - Base64-encoded file content.
 * @param   {string} body.mimeType     - File MIME type.
 * @param   {number} body.fileSize     - Decoded file size in bytes (max 10 MiB).
 * @returns {201} `{ ok: true, upload: UploadMetadata }`
 * @throws  {400} Validation error, invalid ID, or file too large.
 * @throws  {401} Not authenticated.
 * @throws  {404} Loan not found or access denied.
 */
router.post("/loans/:id/uploads", requireUserOrAdmin, async (req, res) => {
  const loanId  = parsePositiveInt(req.params.id);
  if (!loanId) {
    res.status(400).json({ error: "Invalid loan id" });
    return;
  }
  const isAdmin = !!req.session.adminId;

  // Access check: users must own the loan; admins bypass ownership
  if (!isAdmin) {
    const loan = await resolveLoanAccess(loanId, req.session.userId, undefined);
    if (!loan) {
      res.status(404).json({ error: "Loan not found or access denied" });
      return;
    }
  } else {
    const [loan] = await db
      .select({ id: loansTable.id })
      .from(loansTable)
      .where(eq(loansTable.id, loanId))
      .limit(1);
    if (!loan) {
      res.status(404).json({ error: "Loan not found" });
      return;
    }
  }

  const parsed = uploadBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", details: parsed.error.issues });
    return;
  }

  const { docLabel, fileName, fileData, mimeType } = parsed.data;

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    res.status(400).json({ error: "Unsupported file type. Allowed: PDF, JPG, PNG, Excel, Word." });
    return;
  }
  const normalizedBase64 = fileData.replace(/\s+/g, "");
  if (
    normalizedBase64.length % 4 !== 0 ||
    !BASE64_RE.test(normalizedBase64) ||
    normalizedBase64.length > Math.ceil(MAX_FILE_BYTES / 3) * 4
  ) {
    res.status(400).json({ error: "Invalid or oversized file data." });
    return;
  }
  const decodedBytes = Buffer.from(normalizedBase64, "base64");
  if (decodedBytes.length === 0 || decodedBytes.length > MAX_FILE_BYTES) {
    res.status(400).json({ error: "File exceeds the 10 MB limit or is empty." });
    return;
  }

  const [upload] = await db
    .insert(loanUploadsTable)
    .values({
      loanId,
      // Track who uploaded — null when uploaded by an admin (no user session)
      uploadedByUserId: req.session.userId ?? null,
      docLabel,
      fileName,
      fileData: normalizedBase64,
      mimeType,
      fileSize: decodedBytes.length,
    })
    .returning({
      id:              loanUploadsTable.id,
      loanId:          loanUploadsTable.loanId,
      docLabel:        loanUploadsTable.docLabel,
      fileName:        loanUploadsTable.fileName,
      mimeType:        loanUploadsTable.mimeType,
      fileSize:        loanUploadsTable.fileSize,
      uploadedByUserId:loanUploadsTable.uploadedByUserId,
      uploadedAt:      loanUploadsTable.uploadedAt,
    });

  res.status(201).json({ ok: true, upload });
});

/**
 * @description Deletes a specific upload from a loan.
 *   Admins can delete any upload.  Users can only delete uploads from their own loans.
 *
 * @route   DELETE /api/loans/:id/uploads/:uploadId
 * @access  Protected — user (own loan) or admin (any loan).
 * @param   {string} params.id       - Loan ID.
 * @param   {string} params.uploadId - Upload record ID.
 * @returns {200} `{ ok: true }`
 * @throws  {400} Invalid loan ID or upload ID.
 * @throws  {401} Not authenticated.
 * @throws  {403} User does not own the loan.
 * @throws  {404} Upload not found.
 */
router.delete("/loans/:id/uploads/:uploadId", requireUserOrAdmin, async (req, res) => {
  const loanId   = parsePositiveInt(req.params.id);
  const uploadId = parsePositiveInt(req.params.uploadId);
  if (!loanId || !uploadId) {
    res.status(400).json({ error: "Invalid loan id or upload id" });
    return;
  }
  const isAdmin  = !!req.session.adminId;

  const [upload] = await db
    .select()
    .from(loanUploadsTable)
    .where(
      and(
        eq(loanUploadsTable.id, uploadId),
        eq(loanUploadsTable.loanId, loanId)
      )
    )
    .limit(1);

  if (!upload) {
    res.status(404).json({ error: "Upload not found" });
    return;
  }

  if (!isAdmin) {
    const loan = await resolveLoanAccess(loanId, req.session.userId, undefined);
    if (!loan) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
  }

  await db.delete(loanUploadsTable).where(eq(loanUploadsTable.id, uploadId));
  res.json({ ok: true });
});

/**
 * @description Streams a previously uploaded file as a binary download.
 *   Decodes the stored base64 string and sends raw bytes with the original
 *   MIME type and filename as `Content-Disposition: attachment`.
 *
 * @route   GET /api/loans/:id/uploads/:uploadId/download
 * @access  Protected — user (own loan) or admin (any loan).
 * @param   {string} params.id       - Loan ID.
 * @param   {string} params.uploadId - Upload record ID.
 * @returns {200} Binary file stream with appropriate Content-Type header.
 * @throws  {400} Invalid loan ID or upload ID.
 * @throws  {401} Not authenticated.
 * @throws  {403} User does not own the loan.
 * @throws  {404} Upload not found.
 */
router.get("/loans/:id/uploads/:uploadId/download", requireUserOrAdmin, async (req, res) => {
  const loanId   = parsePositiveInt(req.params.id);
  const uploadId = parsePositiveInt(req.params.uploadId);
  if (!loanId || !uploadId) {
    res.status(400).json({ error: "Invalid loan id or upload id" });
    return;
  }
  const isAdmin  = !!req.session.adminId;

  const [upload] = await db
    .select()
    .from(loanUploadsTable)
    .where(
      and(
        eq(loanUploadsTable.id, uploadId),
        eq(loanUploadsTable.loanId, loanId)
      )
    )
    .limit(1);

  if (!upload) {
    res.status(404).json({ error: "Upload not found" });
    return;
  }

  if (!isAdmin) {
    const loan = await resolveLoanAccess(loanId, req.session.userId, undefined);
    if (!loan) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
  }

  // Decode base64 → binary Buffer, then send with hardened attachment headers
  const buffer = Buffer.from(upload.fileData, "base64");
  const safeContentType = ALLOWED_MIME_TYPES.has(upload.mimeType)
    ? upload.mimeType
    : "application/octet-stream";
  setDownloadHeaders(res, safeContentType, upload.fileName, { contentLength: buffer.length });
  res.send(buffer);
});

export default router;
