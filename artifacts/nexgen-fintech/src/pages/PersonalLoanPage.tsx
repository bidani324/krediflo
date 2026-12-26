import { ProductHero } from "./products/ProductHero";
import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { ArrowRight, CheckCircle2, CreditCard, Database } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiStatusBar, DocChecklist, EligibilityMeter, SyncProfileCTA } from "./products/ProductBlocks";
import { useCalculateEmi } from "@workspace/api-client-react";
import { SeoHead } from "@/components/SeoHead";
import { AprDisclosureCard, FaqSection } from "@/components/FaqSection";
import { PRODUCT_APR_SPECS, PRODUCT_FAQS } from "@/data/site-data";

const SYNC_STEPS = [
  {
    num: "01",
    icon: CreditCard,
    title: "CIBIL Sync",
    sub: "Auto-fetched",
    desc: "Enter PAN — Krediflo pulls your complete credit report in 30 seconds.",
    color: "cyan",
  },
  {
    num: "02",
    icon: Database,
    title: "AA Bank Consent",
    sub: "One-tap",
    desc: "Tap once to share your last 6 months' statements via the RBI Account Aggregator framework.",
    color: "amber",
  },
  {
    num: "03",
    icon: CheckCircle2,
    title: "Instant Offers",
    sub: "Live comparison",
    desc: "See personalised offers from 5+ lenders ranked by rate and EMI — apply in under 60 seconds.",
    color: "cyan",
  },
];

export default function PersonalLoanPage() {
  const [principal, setPrincipal] = useState("500000");
  const [rate, setRate]           = useState("10.5");
  const [tenure, setTenure]       = useState("36");
  const calculateEmi = useCalculateEmi();

  return (
    <div className="loan-product flex flex-col w-full">
      <SeoHead
        title="Personal Loan — Starting 10.50% p.a."
        description="Digital personal loans with instant eligibility estimation (zero CIBIL impact), Account Aggregator verification, EMI calculator, and transparent APR disclosures."
        path="/personal-loan"
      />

      <ProductHero product="personal" />

      <ApiStatusBar showMca={false} />

      <section className="py-16 md:py-20 product-inverse">
        <div className="container mx-auto px-4">
          <div className="text-center mb-14">
            <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-3">Sync &amp; Go Flow</p>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              From Intent to Offer in 3 Steps
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Most applicants complete the Krediflo checkout in under 3 minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-0 max-w-4xl mx-auto">
            {SYNC_STEPS.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12 }}
                className="relative flex flex-col items-start p-8"
              >
                {i < SYNC_STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-14 right-0 w-full h-px bg-gradient-to-r from-cyan-500/30 to-transparent translate-x-1/2 z-0" />
                )}
                <div className={`relative z-10 w-12 h-12 rounded-xl border flex items-center justify-center mb-5 ${step.color === "cyan" ? "bg-primary/10 border-primary/20" : "bg-amber-500/10 border-amber-500/30"}`}>
                  <step.icon className={`w-5 h-5 ${step.color === "cyan" ? "text-primary" : "text-amber-400"}`} />
                </div>
                <p className={`text-xs font-bold uppercase tracking-widest mb-1 ${step.color === "cyan" ? "text-primary" : "text-amber-500"}`}>
                  Step {step.num} — {step.sub}
                </p>
                <h3 className="font-bold text-white text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link href="/apply">
              <Button size="lg" className="font-bold shadow-sm  gap-2">
                Start Sync &amp; Go <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <p className="section-label mb-3">Financial Tools</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Personal Loan EMI Calculator</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Calculate your exact monthly outgo before applying.
            </p>
          </div>

          <div className="max-w-xl mx-auto">
            <Card className="shadow-sm border-border/60">
              <CardContent className="p-4 sm:p-8">
                <div className="space-y-5">
                  <div>
                    <Label className="text-xs text-muted-foreground mb-1.5 block">Loan Amount (₹)</Label>
                    <Input type="number" value={principal} onChange={(e) => setPrincipal(e.target.value)}
                      className="h-11 font-mono text-lg" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">Interest Rate (% p.a.)</Label>
                      <Input type="number" step="0.1" value={rate} onChange={(e) => setRate(e.target.value)}
                        className="h-11 font-mono" />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">Tenure (Months)</Label>
                      <Input type="number" value={tenure} onChange={(e) => setTenure(e.target.value)}
                        className="h-11 font-mono" />
                    </div>
                  </div>

                  {/* Quick tenure toggle */}
                  <div className="flex gap-2">
                    {[["12","12"], ["24","24"], ["36","36"], ["48","48"], ["60","60"]].map(([label, val]) => (
                      <button key={val} onClick={() => setTenure(val)}
                        className={`flex-1 h-11 rounded-lg border text-xs font-semibold transition-all ${tenure === val ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary"}`}>
                        {label}m
                      </button>
                    ))}
                  </div>

                  <Button
                    onClick={() => calculateEmi.mutate({ data: { principal: Number(principal), interestRate: Number(rate), tenureMonths: Number(tenure) } })}
                    disabled={calculateEmi.isPending}
                    className="w-full h-11 font-bold"
                  >
                    {calculateEmi.isPending ? "Calculating…" : "Calculate EMI"}
                  </Button>

                  {calculateEmi.data && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-2 gap-3">
                      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Monthly EMI</p>
                        <p className="text-2xl font-bold text-primary font-mono">
                          ₹{calculateEmi.data.emi.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-border text-center">
                        <p className="text-xs text-muted-foreground mb-1">Total Interest</p>
                        <p className="text-2xl font-bold font-mono">
                          ₹{calculateEmi.data.totalInterest.toLocaleString("en-IN")}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <EligibilityMeter type="personal" />

      <AprDisclosureCard spec={PRODUCT_APR_SPECS.personal} productName="Personal Loan" />
      <FaqSection items={PRODUCT_FAQS.personal} title="Personal Loan FAQs" />

      <DocChecklist type="personal" />

      <SyncProfileCTA
        heading="Pre-Eligibility in Minutes. Sanction in ~48 Hours."
        sub="No branch visits, minimal paperwork. Start with a zero-impact estimate before consenting."
      />
    </div>
  );
}
