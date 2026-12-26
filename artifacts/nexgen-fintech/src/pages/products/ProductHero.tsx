import { ArrowDown, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { PRODUCTS_BY_KEY } from "@/data/loan-content";
import type { ProductKey } from "@/data/site-data";

interface ProductIntro {
  title: string;
  summary: string;
  applyLabel: string;
  calculator: { anchor: string; label: string };
  facts: [value: string, label: string][];
}

// These are the public product highlights, not the assumptions used for eligibility.
const introductions: Record<ProductKey, ProductIntro> = {
  home: {
    title: "A place to call your own.",
    summary:
      "Compare home loans across 40+ bank partners. Check your eligibility with CIBIL and Account Aggregator, or see how much you could save by transferring your balance.",
    applyLabel: "Apply for a home loan",
    calculator: {
      anchor: "balance-transfer",
      label: "Balance transfer calculator",
    },
    facts: [
      ["8.40%", "Starting rate p.a."],
      ["90%", "Max. loan to value"],
      ["30 years", "Max. tenure"],
      ["40+", "Bank partners"],
    ],
  },
  lap: {
    title: "Put your property to work.",
    summary:
      "Borrow against a residential, commercial or industrial property. Estimate how much you can borrow and verify your business details through MCA.",
    applyLabel: "Apply against property",
    calculator: { anchor: "ltv-estimator", label: "LTV estimator" },
    facts: [
      ["9.00%", "Starting rate p.a."],
      ["70%", "Max. residential LTV"],
      ["60%", "Max. commercial LTV"],
      ["15 years", "Max. tenure"],
    ],
  },
  business: {
    title: "Room for your business to grow.",
    summary:
      "Check eligibility for an unsecured loan of up to ₹75 lakh. Krediflo verifies director details, company standing and financial information directly through MCA21.",
    applyLabel: "Apply with MCA verification",
    calculator: { anchor: "eligibility-engine", label: "Check eligibility" },
    facts: [
      ["11%", "Starting rate p.a."],
      ["₹2 Cr", "Max. loan"],
      ["None", "Collateral up to ₹75L"],
      ["48 hrs", "Sanction time"],
    ],
  },
  personal: {
    title: "For the plans you have in mind.",
    summary:
      "Estimate your monthly payments and check eligibility with your consent. Connect your bank through Account Aggregator instead of uploading statements.",
    applyLabel: "Sync & Go — apply now",
    calculator: { anchor: "eligibility-engine", label: "Check eligibility" },
    facts: [
      ["10.50%", "Starting rate p.a."],
      ["₹40L", "Max. loan"],
      ["60 sec", "Eligibility check"],
      ["Zero", "Document uploads"],
    ],
  },
};

export function ProductHero({ product }: { product: ProductKey }) {
  const intro = introductions[product];
  return (
    <section className="product-intro border-b bg-background">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-10 sm:px-8 md:grid-cols-[1.3fr_1fr] md:items-center md:py-16 lg:gap-16">
        <div className="page-enter min-w-0">
          <p className="section-label">{PRODUCTS_BY_KEY[product].label}</p>
          <h1 className="page-title mt-5 max-w-[16ch] text-balance">
            {intro.title}
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground lg:text-lg">
            {intro.summary}
          </p>
          <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row">
            <Button asChild size="lg" className="px-5">
              <Link href="/apply" data-testid={`link-apply-${product}`}>
                {intro.applyLabel}
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="px-5">
              <a
                href={`#${intro.calculator.anchor}`}
                data-testid={`link-calculator-${product}`}
              >
                {intro.calculator.label}
                <ArrowDown />
              </a>
            </Button>
          </div>
          <dl className="mt-9 grid grid-cols-2 gap-x-3 gap-y-5 border-t pt-6 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
            {intro.facts.map(([value, label]) => (
              <div
                key={label}
                className="flex flex-col-reverse justify-end gap-1"
              >
                <dt className="text-xs font-medium text-muted-foreground">
                  {label}
                </dt>
                <dd className="text-xl font-semibold tracking-tight tabular-nums lg:text-2xl">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="product-art hidden overflow-hidden rounded-xl md:block">
          <img
            src={PRODUCTS_BY_KEY[product].image}
            alt=""
            className="aspect-square w-full object-cover"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
