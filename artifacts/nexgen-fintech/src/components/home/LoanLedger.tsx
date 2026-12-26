import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import type { LoanProduct } from "@/data/loan-content";

export function LoanLedger({
  products,
  idPrefix,
}: {
  products: LoanProduct[];
  idPrefix: string;
}) {
  return (
    <div className="kh-ledger">
      <div className="kh-ledger-head">
        <h2 className="kf-display">Loan Products</h2>
        <p className="kh-lede">
          Compare indicative rates, fees, and eligibility — all from one
          platform.
        </p>
      </div>
      <ul>
        {products.map((p) => (
          <li key={p.href}>
            <Link
              href={p.href}
              className="kh-ledger-row"
              data-testid={`${idPrefix}-${p.href.slice(1)}`}
            >
              <span className="kh-ledger-door">
                <img src={p.image} alt="" loading="lazy" />
              </span>
              <span className="kh-ledger-name">
                <strong className="kf-display">{p.label}</strong>
                <span>{p.highlight}</span>
              </span>
              <span className="kh-ledger-desc">{p.description}</span>
              <span className="kh-ledger-rate">
                <small>Starting</small>
                {p.rate}
              </span>
              <span className="kh-ledger-go">
                Explore &amp; Check Rates <ArrowRight aria-hidden="true" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
