import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import type { LoanStep } from "@/data/loan-content";

export function StepsStair({
  steps,
  idPrefix,
}: {
  steps: LoanStep[];
  idPrefix: string;
}) {
  return (
    <div className="kh-stair">
      <div className="kh-stair-head">
        <h2 className="kf-display">How Krediflo Works</h2>
        <p className="kh-lede">
          Four transparent steps from rate check to sanction tracking.
        </p>
        <Link
          href="/apply"
          className="kf-cta kh-cta-gold"
          data-testid={`${idPrefix}-start-application`}
        >
          Start My Loan Application <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <ol>
        {steps.map((s, i) => (
          <li key={s.step} className={`is-s${i + 1}`}>
            <div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
            <span className="kh-riser" aria-hidden="true">
              <span>{Number(s.step)}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
