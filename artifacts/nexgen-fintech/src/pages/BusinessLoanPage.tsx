import { ProductHero } from "./products/ProductHero";
import { motion } from "framer-motion";
import { Building2, ShieldCheck, TrendingUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ApiStatusBar, DocChecklist, EligibilityMeter, SyncProfileCTA } from "./products/ProductBlocks";
import { SeoHead } from "@/components/SeoHead";
import { AprDisclosureCard, FaqSection } from "@/components/FaqSection";
import { SmartEmiCalculator } from "@/components/SmartCalculators";
import { PRODUCT_APR_SPECS, PRODUCT_FAQS } from "@/data/site-data";

const MCA_POWERS = [
  {
    icon: Building2,
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20",
    title: "Auto Director KYC",
    desc: "Director names, DIN numbers, and KYC status fetched instantly from MCA21 — zero manual entry.",
  },
  {
    icon: ShieldCheck,
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    title: "Company Standing Check",
    desc: "Active / Struck-Off status verified via the Krediflo Instant Verification Engine. Lenders get real-time data, not month-old PDFs.",
  },
  {
    icon: TrendingUp,
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20",
    title: "Faster Credit Decision",
    desc: "Banks reduce TAT from 10 days to 48 hours when MCA data is pre-populated by Krediflo.",
  },
];

export default function BusinessLoanPage() {
  return (
    <div className="loan-product flex flex-col w-full">
      <SeoHead
        title="Business Loan — Starting 11.00% p.a."
        description="Unsecured business loans up to ₹75L+ with consent-based MCA21 verification, Account Aggregator banking analysis, EMI calculator, and transparent fee disclosures."
        path="/business-loan"
      />

      <ProductHero product="business" />

      <ApiStatusBar highlightMca />

      <EligibilityMeter type="business" />

      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <p className="section-label mb-3">MCA API Integration</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Powered by the Krediflo Instant Verification Engine</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Our MCA integration eliminates the biggest bottleneck in business loan processing.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {MCA_POWERS.map((item, i) => (
              <motion.div key={item.title}
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <Card className="h-full border-border/60 hover:shadow-md hover:border-cyan-500/30 transition-all">
                  <CardContent className="pt-7 pb-7 flex flex-col gap-4">
                    <div className={`w-11 h-11 rounded-xl border ${item.bg} flex items-center justify-center`}>
                      <item.icon className={`w-5 h-5 ${item.color}`} />
                    </div>
                    <div>
                      <h3 className="font-bold mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-muted/40">
        <div className="container mx-auto px-4 max-w-2xl">
          <SmartEmiCalculator
            defaultPrincipal={1500000}
            defaultRate={12.5}
            defaultTenure={36}
            maxPrincipal={20000000}
            maxTenure={84}
            title="Business Loan EMI Calculator"
            description="Estimate monthly working capital repayments and download a CSV schedule."
          />
        </div>
      </section>

      <AprDisclosureCard spec={PRODUCT_APR_SPECS.business} productName="Business Loan" />
      <FaqSection items={PRODUCT_FAQS.business} title="Business Loan FAQs" />

      <DocChecklist type="business" />

      <SyncProfileCTA
        heading="Business Funding. Verified in Minutes."
        sub="MCA data fetched automatically. Your eligibility check takes under 60 seconds."
      />
    </div>
  );
}
