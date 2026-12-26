/** Public quotations. The server returns a 12-month preview, not the full CSV schedule. */
import { Router, type IRouter } from "express";
import {
  CalculateEmiBody,
  CalculateEmiResponse,
  CalculateBalanceTransferBody,
  CalculateBalanceTransferResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

// Carry full precision through the schedule and comparisons. Round only in responses.
function monthlyEmi(
  principal: number,
  annualRate: number,
  months: number,
): number {
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

function roundToPaise(value: number) {
  return Math.round(value * 100) / 100;
}

router.post("/calculators/emi", async (req, res): Promise<void> => {
  const parsed = CalculateEmiBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { principal, interestRate, tenureMonths } = parsed.data;
  const monthlyRate = interestRate / 12 / 100;

  const emi = monthlyEmi(principal, interestRate, tenureMonths);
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
      payment: roundToPaise(emi),
      principal: roundToPaise(principalPaid),
      interest: roundToPaise(interest),
      balance: Math.max(0, roundToPaise(balance)),
    });
  }

  res.json(
    CalculateEmiResponse.parse({
      emi: roundToPaise(emi),
      totalPayable: roundToPaise(totalPayable),
      totalInterest: roundToPaise(totalInterest),
      principal,
      schedule,
    }),
  );
});

router.post(
  "/calculators/balance-transfer",
  async (req, res): Promise<void> => {
    const parsed = CalculateBalanceTransferBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }

    const {
      currentPrincipal,
      currentRate,
      newRate,
      remainingTenureMonths,
      processingFee,
    } = parsed.data;

    const currentEmi = monthlyEmi(
      currentPrincipal,
      currentRate,
      remainingTenureMonths,
    );
    const newEmi = monthlyEmi(currentPrincipal, newRate, remainingTenureMonths);
    const currentTotalPayable = currentEmi * remainingTenureMonths;
    const newTotalPayable = newEmi * remainingTenureMonths;
    const savings = currentTotalPayable - newTotalPayable;
    const fees = processingFee ?? 0;
    const netSavings = savings - fees;
    const monthlySavings = currentEmi - newEmi;
    const breakEvenMonths =
      fees > 0 && monthlySavings > 0 ? Math.ceil(fees / monthlySavings) : 0;

    res.json(
      CalculateBalanceTransferResponse.parse({
        currentEmi: roundToPaise(currentEmi),
        newEmi: roundToPaise(newEmi),
        currentTotalPayable: roundToPaise(currentTotalPayable),
        newTotalPayable: roundToPaise(newTotalPayable),
        savings: roundToPaise(savings),
        netSavingsAfterFees: roundToPaise(netSavings),
        breakEvenMonths,
        worthTransferring: netSavings > 0,
      }),
    );
  },
);

export default router;
