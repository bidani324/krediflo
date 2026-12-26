import { useEffect, useState } from "react";
import { Link } from "wouter";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { ProductKey } from "@/data/site-data";
import type { LoanProduct } from "@/data/loan-content";
import { DoorLeaves, Toran, Transom } from "./DoorArt";

const TRUST = [
  { icon: ShieldCheck, label: "TLS Encrypted Data" },
  { icon: CheckCircle2, label: "DPDP Consent Ledger" },
  { icon: TrendingUp, label: "Live Loan Tracking" },
];

export function HomeHero({ products }: { products: LoanProduct[] }) {
  const { user } = useAuth();
  const [open, setOpen] = useState<ProductKey | null>(null);
  const current = products.find((p) => p.kind === open) ?? products[0];

  // The first door swings open once the wall has painted.
  useEffect(() => {
    const t = window.setTimeout(() => setOpen((o) => o ?? "home"), 350);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <section className="kh-hero">
      <div className="kh-wall">
        <div className="kh-hero-copy">
          {user && (
            <p className="kh-greeting md:hidden" data-testid="text-greeting">
              Hi, {user.firstName}
            </p>
          )}
          <h1>Compare loans before you apply.</h1>
          <p className="kh-hero-sub">
            Explore home, property, business and personal loans from regulated
            lenders. Check your eligibility without affecting your credit score.
          </p>
          <div className="kh-actions">
            <a
              href="#eligibility"
              className="kf-cta kh-cta-wall"
              data-testid="button-check-eligibility"
            >
              Check eligibility <ArrowRight aria-hidden="true" />
            </a>
            <Link
              href="/dashboard"
              className="kf-cta-line"
              data-testid="button-track-applications"
            >
              <Activity aria-hidden="true" /> Track application
            </Link>
          </div>
          <p className="kh-dsa">Official DSA partner · 40+ banks and NBFCs</p>
        </div>

        <div
          className="kd-row"
          role="group"
          aria-label="Select a loan to compare rates"
        >
          {products.map((p) => (
            <Link
              href={p.href}
              key={p.kind}
              id={`door-${p.kind}`}
              className={`kd-door is-${p.kind} ${open === p.kind ? "is-open" : ""}`}
              aria-label={`${p.label}, starting ${p.rate}. Explore loan details`}
              onFocus={() => setOpen(p.kind)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setOpen(p.kind);
              }}
              data-testid={`link-door-${p.kind}`}
            >
              <Transom kind={p.kind} />
              <span className="kd-frame">
                <span className="kd-scene">
                  <img src={p.image} alt="" />
                </span>
                <Toran />
                <DoorLeaves kind={p.kind} />
              </span>
            </Link>
          ))}
        </div>
      </div>

      <div className="kh-step">
        <div className="kh-step-inner">
          <ul className="kh-trust">
            {TRUST.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Icon aria-hidden="true" /> {label}
              </li>
            ))}
          </ul>
          <div className="kh-plates">
            <div
              className="kh-plate-names"
              role="group"
              aria-label="Choose a loan product to compare"
            >
              {products.map((p) => (
                <button
                  key={p.kind}
                  type="button"
                  className={`is-${p.kind} ${current.kind === p.kind ? "is-on" : ""}`}
                  aria-pressed={current.kind === p.kind}
                  onClick={() => setOpen(p.kind)}
                  data-testid={`button-product-${p.kind}`}
                >
                  {p.short}
                </button>
              ))}
            </div>
            <Link
              href={current.href}
              className="kh-plate"
              aria-label={`${current.label}, starting at ${current.rate}. Explore product details`}
              data-testid="link-open-door"
            >
              <span
                key={current.kind}
                className="kh-plate-text"
                aria-live="polite"
                aria-atomic="true"
              >
                <strong>{current.label}</strong>
                <span>{current.highlight}</span>
              </span>
              <span className="kh-plate-rate">
                <small>Starting</small> {current.rate}
              </span>
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
