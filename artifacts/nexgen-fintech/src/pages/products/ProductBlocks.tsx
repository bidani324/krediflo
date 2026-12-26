import { motion } from "framer-motion";
import { Link } from "wouter";
import { Database, Building2, CreditCard, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export { DocChecklist } from "./DocChecklist";
export { LBTCalculator } from "./BalanceTransfer";
export { LTVEstimator } from "./PropertyEstimator";
export { EligibilityMeter } from "./EligibilityMeter";

const API_ITEMS = [
  {
    key: "cibil",
    label: "CIBIL Credit",
    sub: "Instant Verify",
    Icon: CreditCard,
  },
  {
    key: "banking",
    label: "Bank Statements",
    sub: "via AA Framework",
    Icon: Database,
  },
  { key: "mca", label: "MCA Company", sub: "Instant Verify", Icon: Building2 },
];

export function ApiStatusBar({
  highlightMca = false,
  showMca = true,
}: {
  highlightMca?: boolean;
  showMca?: boolean;
}) {
  const items = showMca
    ? API_ITEMS
    : API_ITEMS.filter((item) => item.key !== "mca");
  return (
    <div className="border-b bg-muted/50 px-5 py-5">
      <ul
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3"
        aria-label="Real-time verification"
      >
        {items.map(({ key, label, sub, Icon }) => (
          <li key={key} className="flex items-center gap-2 text-sm">
            <Icon
              size={18}
              className={
                highlightMca && key === "mca"
                  ? "text-amber-700 dark:text-amber-300"
                  : "text-primary"
              }
            />
            <span className="font-semibold">{label}</span>
            <span className="text-muted-foreground">{sub}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SyncProfileCTA({
  heading,
  sub,
}: {
  heading: string;
  sub: string;
}) {
  return (
    <section className="py-16 md:py-20 product-inverse relative overflow-hidden">
      <div className="container mx-auto px-4 relative z-10 text-center max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            {heading}
          </h2>
          <p className="text-white/80 mb-8 text-lg">{sub}</p>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/20 text-[#f9ca65] text-xs mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            No PDF uploads. No paperwork. Secure API fetch.
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto px-10 h-13 text-base font-bold shadow-sm  gap-2"
            >
              <Link href="/apply">
                Sync Profile &amp; Apply <ArrowRight className="w-5 h-5" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="w-full sm:w-auto px-8 h-13 text-base border-white/40 text-white hover:bg-white/10 hover:border-white/75"
            >
              <Link href="/#eligibility">Check Eligibility</Link>
            </Button>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-4 max-w-sm mx-auto">
            {[
              { v: "40+", l: "Banks & NBFCs" },
              { v: "48 hrs", l: "Avg. Sanction" },
              { v: "2,000+", l: "Customers" },
            ].map(({ v, l }) => (
              <div key={l} className="text-center">
                <p className="text-xl font-bold text-[#f9ca65]">{v}</p>
                <p className="text-xs text-white/75 mt-0.5">{l}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
