export interface DocRecord {
  id: number;
  applicantId: number;
  docType: string;
  status: string;
  data: any;
  fileName: string | null;
  hasFile: boolean;
  fetchedAt: string | null;
}

export interface UploadRecord {
  id: number;
  loanId: number;
  docLabel: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedByUserId: number | null;
  uploadedAt: string;
}

export const UPLOAD_LABELS = [
  "Bank Statement",
  "Property Papers",
  "IT Returns",
  "Salary Slips",
  "Form 16",
  "Balance Sheet",
  "P&L Statement",
  "Photograph",
  "NOC / No Objection Certificate",
  "Sanction Letter",
  "Other",
];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
