/**
 * @fileoverview Spreadsheet formula-injection protection helper.
 *
 * Prefixing strings that start with `=`, `+`, `-`, `@`, tab, or CR prevents
 * Excel / LibreOffice from evaluating attacker-controlled input as formulas.
 */

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

export function safeExcelCell(value: unknown): string | number | boolean {
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value == null) return "";
  const str = String(value);
  return FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
}
