import type { ProductKey } from "@/data/site-data";

// Local, pre-application estimates. The API's printable preview uses different
// rounding and a 12-month schedule, so these functions deliberately stand alone.

export function formatInr(amount: number): string {
  return `₹${Math.round(Number.isFinite(amount) ? amount : 0).toLocaleString("en-IN")}`;
}

export function formatCompactInr(amount: number): string {
  if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(2)} L`;
  return formatInr(amount);
}

export function calcMonthlyEmi(
  principal: number,
  annualRate: number,
  months: number,
) {
  if (principal <= 0 || months <= 0)
    return { emi: 0, totalPayment: 0, totalInterest: 0 };
  const r = annualRate / 12 / 100;
  if (r <= 0) {
    const emi = principal / months;
    return { emi, totalPayment: principal, totalInterest: 0 };
  }
  const factor = Math.pow(1 + r, months);
  const emi = (principal * r * factor) / (factor - 1);
  const totalPayment = emi * months;
  return {
    emi,
    totalPayment,
    totalInterest: Math.max(0, totalPayment - principal),
  };
}

export function amortizationCsv(
  principal: number,
  annualRate: number,
  months: number,
) {
  const { emi } = calcMonthlyEmi(principal, annualRate, months);
  const r = annualRate / 12 / 100;
  let balance = principal;
  const rows = ["Month,Opening Balance,EMI,Principal,Interest,Closing Balance"];
  for (let m = 1; m <= months; m++) {
    const interest = r > 0 ? balance * r : 0;
    const principalPaid = Math.min(balance, emi - interest);
    const closing = Math.max(0, balance - principalPaid);
    rows.push(
      [
        m,
        balance.toFixed(0),
        emi.toFixed(0),
        principalPaid.toFixed(0),
        interest.toFixed(0),
        closing.toFixed(0),
      ].join(","),
    );
    balance = closing;
  }
  return rows.join("\n");
}

export function compareTransfer(
  principal: number,
  currentRate: number,
  newRate: number,
  tenure: number,
  fee: number,
) {
  const oldCalc = calcMonthlyEmi(principal, currentRate, tenure);
  const newCalc = calcMonthlyEmi(principal, newRate, tenure);
  const monthlySavings = oldCalc.emi - newCalc.emi;
  const grossSavings = oldCalc.totalInterest - newCalc.totalInterest;
  const netSavings = grossSavings - fee;
  const breakEvenMonths =
    monthlySavings > 0 ? Math.ceil(fee / monthlySavings) : null;
  return {
    oldEmi: oldCalc.emi,
    newEmi: newCalc.emi,
    monthlySavings,
    grossSavings,
    netSavings,
    breakEvenMonths,
    worth: netSavings > 0,
  };
}

interface ProductAssumptions {
  label: string;
  rate: number;
  tenure: number;
  /** Fraction of monthly income available for fixed obligations, including existing EMIs. */
  foir: number;
  rateBand: string;
  lenders: number;
}

export const PRODUCT_META: Record<ProductKey, ProductAssumptions> = {
  home: {
    label: "Home Loan",
    rate: 8.5,
    tenure: 240,
    foir: 0.55,
    rateBand: "8.40% – 10.50%",
    lenders: 10,
  },
  lap: {
    label: "Loan Against Property",
    rate: 9.5,
    tenure: 180,
    foir: 0.55,
    rateBand: "9.00% – 12.75%",
    lenders: 12,
  },
  business: {
    label: "Business Loan",
    rate: 12.5,
    tenure: 36,
    foir: 0.45,
    rateBand: "11.00% – 18.50%",
    lenders: 11,
  },
  personal: {
    label: "Personal Loan",
    rate: 11.5,
    tenure: 48,
    foir: 0.5,
    rateBand: "10.50% – 17.50%",
    lenders: 12,
  },
};

export function estimateEligibility(
  income: number,
  existingEmi: number,
  meta: ProductAssumptions,
) {
  const maxEmiCapacity = Math.max(0, income * meta.foir - existingEmi);
  const r = meta.rate / 12 / 100;
  const factor = Math.pow(1 + r, meta.tenure);
  const maxLoan =
    maxEmiCapacity > 0
      ? Math.floor((maxEmiCapacity * (factor - 1)) / (r * factor))
      : 0;
  return {
    maxEmiCapacity,
    maxLoan,
    lenders: maxLoan >= 100000 ? meta.lenders : 0,
  };
}
