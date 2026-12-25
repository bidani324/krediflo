import { useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { AprSpec, FaqItem } from "@/data/site-data";

export function AprDisclosureCard({ spec, productName }: { spec: AprSpec; productName: string }) {
  return (
    <section className="py-16 bg-muted/40 border-y border-border/60">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-8 space-y-2">
          <Badge variant="secondary" className="text-[11px] uppercase tracking-wider font-medium">
            Key Facts &amp; Transparency
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            {productName} Rates, Fees &amp; APR
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Interest Rate Band", value: spec.rateRange },
            { label: "Indicative APR", value: spec.aprRange },
            { label: "Processing Fee", value: spec.processingFee },
            { label: "Repayment Tenure", value: spec.tenureRange },
          ].map((item) => (
            <Card key={item.label} className="border-border/70 shadow-none">
              <CardContent className="p-4">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1.5">
                  {item.label}
                </p>
                <p className="text-sm font-semibold text-foreground">{item.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-primary/20 bg-primary/5 shadow-none">
          <CardContent className="p-5 text-xs sm:text-sm text-muted-foreground space-y-2.5 leading-relaxed">
            <p>
              <strong className="text-foreground">Representative Example:</strong> {spec.example}
            </p>
            <Separator className="bg-primary/15" />
            <p>
              <strong className="text-foreground">Foreclosure / Prepayment:</strong> {spec.foreclosure}
            </p>
            <p className="text-xs">
              Rates and fees are indicative and vary by lender, credit score, income profile, and location. Exact
              terms are provided in the lender&apos;s Key Fact Statement (KFS) prior to agreement.
            </p>
          </CardContent>
        </Card>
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
        <div className="text-center mb-10 space-y-2">
          <Badge variant="secondary" className="text-[11px] uppercase tracking-wider font-medium">
            Answers &amp; Clarity
          </Badge>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">{title}</h2>
        </div>

        <Card className="border-border/70 shadow-none">
          <CardContent className="px-5 py-1">
            <Accordion type="single" collapsible defaultValue="faq-0" className="w-full">
              {items.map((item, idx) => (
                <AccordionItem key={item.q} value={`faq-${idx}`} className="last:border-b-0">
                  <AccordionTrigger className="text-left text-sm sm:text-base font-semibold hover:no-underline hover:text-primary py-4">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
