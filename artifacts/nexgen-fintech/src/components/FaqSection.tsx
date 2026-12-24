import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { AprSpec, FaqItem } from "@/data/site-data";

export function AprDisclosureCard({ spec, productName }: { spec: AprSpec; productName: string }) {
  return (
    <section className="py-16 bg-slate-50 dark:bg-slate-900/20 border-y border-border/50">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-8">
          <p className="text-[10px] font-semibold tracking-widest uppercase text-cyan-500 mb-2">
            Key Facts &amp; Transparency
          </p>
          <h2 className="text-2xl md:text-3xl font-bold">{productName} Rates, Fees &amp; APR</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Interest Rate Band", value: spec.rateRange },
            { label: "Indicative APR", value: spec.aprRange },
            { label: "Processing Fee", value: spec.processingFee },
            { label: "Repayment Tenure", value: spec.tenureRange },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-border bg-card p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{item.label}</p>
              <p className="text-sm font-semibold text-foreground">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 text-xs sm:text-sm text-muted-foreground space-y-1.5 leading-relaxed">
          <p>
            <strong className="text-foreground">Representative Example:</strong> {spec.example}
          </p>
          <p>
            <strong className="text-foreground">Foreclosure / Prepayment:</strong> {spec.foreclosure}
          </p>
          <p className="text-[11px]">
            Rates and fees are indicative and vary by lender, credit score, income profile, and location. Exact
            terms are provided in the lender&apos;s Key Fact Statement (KFS) prior to agreement.
          </p>
        </div>
      </div>
    </section>
  );
}

export function FaqSection({
  items,
  title = "Frequently Asked Questions",
  injectSchema = true,
}: {
  items: readonly FaqItem[];
  title?: string;
  injectSchema?: boolean;
}) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    if (!injectSchema || items.length === 0) return;
    const id = "kf-faq-jsonld";
    const existing = document.getElementById(id);
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: items.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
    document.head.appendChild(script);
    return () => {
      const cleanup = document.getElementById(id);
      if (cleanup) cleanup.remove();
    };
  }, [items, injectSchema]);

  return (
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="text-center mb-10">
          <p className="text-[10px] font-semibold tracking-widest uppercase text-cyan-500 mb-2">
            Answers &amp; Clarity
          </p>
          <h2 className="text-2xl md:text-3xl font-bold">{title}</h2>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const open = openIdx === idx;
            return (
              <div key={item.q} className="rounded-xl border border-border bg-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? null : idx)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-accent/50 transition-colors"
                >
                  <span className="font-semibold text-sm sm:text-base text-foreground">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </button>
                {open && (
                  <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
