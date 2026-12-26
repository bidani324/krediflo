import { ProductHero } from "./products/ProductHero";
import { motion } from "framer-motion";
import { Landmark, Building2, Home as HomeIcon, Store } from "lucide-react";
import { ApiStatusBar, DocChecklist, LTVEstimator, LBTCalculator, SyncProfileCTA } from "./products/ProductBlocks";
import { SeoHead } from "@/components/SeoHead";
import { AprDisclosureCard, FaqSection } from "@/components/FaqSection";
import { PRODUCT_APR_SPECS, PRODUCT_FAQS } from "@/data/site-data";

const PROPERTY_TYPES = [
  { icon: HomeIcon,   label: "Residential",         note: "Flat / Villa / Plot — up to 70% LTV",      color: "text-primary",  bg: "bg-primary/10 border-primary/20" },
  { icon: Building2,  label: "Commercial",          note: "Office / Warehouse — up to 60% LTV",       color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  { icon: Store,      label: "Industrial / Mixed",  note: "Factory / Plot — up to 55% LTV",           color: "text-primary",  bg: "bg-primary/10 border-primary/20" },
  { icon: Landmark,   label: "Self-Occupied",       note: "Business premises — LAP with MCA API link", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
];

export default function LAPPage() {
  return (
    <div className="loan-product flex flex-col w-full">
      <SeoHead
        title="Loan Against Property (LAP) — Starting 9.00% p.a."
        description="Estimate your residential or commercial property LTV up to 70%, compare indicative APR/fees across partner lenders, and check LAP balance transfer savings."
        path="/lap"
      />

      <ProductHero product="lap" />

      <ApiStatusBar highlightMca />

      <LTVEstimator />

      <section className="py-20 product-inverse">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-[10px] font-semibold tracking-widest uppercase text-amber-400 mb-3">Property Coverage</p>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">All Property Types Accepted</h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Unlike many lenders, Krediflo processes LAP on residential, commercial, and mixed-use properties.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 max-w-5xl mx-auto">
            {PROPERTY_TYPES.map((p, i) => (
              <motion.div
                key={p.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
              >
                <div className={`p-6 rounded-2xl border ${p.bg} h-full`}>
                  <div className={`w-10 h-10 rounded-xl ${p.bg} flex items-center justify-center mb-4`}>
                    <p.icon className={`w-5 h-5 ${p.color}`} />
                  </div>
                  <h3 className={`font-bold text-white mb-2`}>{p.label}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{p.note}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <LBTCalculator defaultNewRate="9.0" anchor="balance-transfer" focusLabel="Rate Reduction Savings" />

      <AprDisclosureCard spec={PRODUCT_APR_SPECS.lap} productName="LAP" />
      <FaqSection items={PRODUCT_FAQS.lap} title="Loan Against Property FAQs" />

      <DocChecklist type="lap" />

      <SyncProfileCTA
        heading="Your Property. Unlocked in 48 Hours."
        sub="Get your LTV estimate and sanction letter without stepping into a bank."
      />
    </div>
  );
}
