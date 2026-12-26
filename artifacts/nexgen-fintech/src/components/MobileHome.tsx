import { Shield, CheckCircle2, TrendingUp } from "lucide-react";
import type { LoanProduct, LoanStep } from "@/data/loan-content";
import { LoanLedger } from "./home/LoanLedger";
import { StepsStair } from "./home/StepsStair";

/** Phone order: choose a loan, see the steps, then the shared sections follow. */
export function MobileHome({
  products,
  steps,
}: {
  products: LoanProduct[];
  steps: LoanStep[];
}) {
  return (
    <div className="md:hidden" data-testid="mobile-home">
      <LoanLedger products={products} idPrefix="card-product" />
      <StepsStair steps={steps} idPrefix="button-mobile" />
      <ul className="kh-mobile-trust">
        <li>
          <Shield aria-hidden="true" /> SSL Encrypted
        </li>
        <li>
          <CheckCircle2 aria-hidden="true" /> RBI-Compliant AA
        </li>
        <li>
          <TrendingUp aria-hidden="true" /> Live Tracking
        </li>
      </ul>
    </div>
  );
}
