export const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  submitted: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  docs_procured:
    "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  under_review:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  sent_to_bank:
    "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  approved: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
  rejected: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

/** One decimal for headline totals; two on case lists and detail views. */
export function formatLoanAmount(amount: number, decimals: 1 | 2 = 2) {
  if (amount >= 10_000_000)
    return `₹${(amount / 10_000_000).toFixed(decimals)}Cr`;
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(decimals)}L`;
  return `₹${amount.toLocaleString("en-IN")}`;
}
