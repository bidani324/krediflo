import { ProductHero } from "./products/ProductHero";
import { motion } from "framer-motion";
import { Percent, TrendingDown, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ApiStatusBar, DocChecklist, LBTCalculator, SyncProfileCTA } from "./products/ProductBlocks";
import { SeoHead } from "@/components/SeoHead";
import { AprDisclosureCard, FaqSection } from "@/components/FaqSection";
import { SmartEmiCalculator } from "@/components/SmartCalculators";
import { PRODUCT_APR_SPECS, PRODUCT_FAQS } from "@/data/site-data";

const WHY = [
  {
    icon: Percent,
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20",
    title: "Lowest Rate. Guaranteed.",
    desc: "8.40% p.a. starting rates via exclusive DSA relationships with 40+ banks. We negotiate on your behalf.",
  },
  {
    icon: TrendingDown,
    color: "text-amber-400",
    bg: "bg-amber-500/10 border-amber-500/20",
    title: "BT Reduces Tenure by Years",
    desc: "Even a 1% rate reduction on ₹50L for 20 years saves ₹7.5L+. Our balance transfer team makes it seamless.",
  },
  {
    icon: ShieldCheck,
    color: "text-primary",
    bg: "bg-primary/10 border-primary/20",
    title: "Zero Physical Doc Uploads",
    desc: "CIBIL, PAN, and Bank Statements are auto-fetched via APIs. Just bring original property documents.",
  },
];

export default function HomeLoanPage() {
  return (
    <div className="loan-product flex flex-col w-full">
      <SeoHead
        title="Home Loan — Starting 8.40% p.a."
        description="Compare Indian Home Loan interest rates, calculate EMIs and Balance Transfer savings with editable fees, and check lender transparency disclosures."
        path="/home-loan"
      />

      <ProductHero product="home" />

      <ApiStatusBar />

      <LBTCalculator defaultNewRate="8.4" anchor="balance-transfer" focusLabel="Tenure Reduction" />

      <section className="py-20 bg-muted/40">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <p className="section-label mb-3">Why Krediflo</p>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">More Than a DSA</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              A full-stack home loan fintech platform built on real-time API integrations.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {WHY.map((item, i) => (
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

      <section className="py-16 bg-background">
        <div className="container mx-auto px-4 max-w-2xl">
          <SmartEmiCalculator
            defaultPrincipal={5000000}
            defaultRate={8.4}
            defaultTenure={240}
            title="Home Loan EMI Calculator"
            description="Plan your monthly EMI, interest breakup, and download a CSV amortization schedule."
          />
        </div>
      </section>

      <AprDisclosureCard spec={PRODUCT_APR_SPECS.home} productName="Home Loan" />
      <FaqSection items={PRODUCT_FAQS.home} title="Home Loan FAQs" />

      <DocChecklist type="home" />

      <SyncProfileCTA
        heading="Your Dream Home. Synced in Seconds."
        sub="Apply now and get a sanction letter from our bank partners within 48 hours."
      />
    </div>
  );
}
