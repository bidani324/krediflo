import { motion } from "framer-motion";
import { CheckCircle2, ShieldCheck, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type LoanProductType = "home" | "lap" | "business" | "personal";

const DOC_DATA: Record<
  LoanProductType,
  {
    apiDocs: { label: string; source: string }[];
    physicalDocs: { label: string; note?: string }[];
  }
> = {
  home: {
    apiDocs: [
      { label: "CIBIL Credit Report", source: "Krediflo Verification Engine" },
      { label: "PAN Verification", source: "Krediflo Verification Engine" },
      { label: "Bank Statements — 6 months", source: "Account Aggregator" },
    ],
    physicalDocs: [
      { label: "Property Sale Deed / Agreement" },
      { label: "Property Chain Documents", note: "Link docs / title search" },
      { label: "Demand Letter", note: "From builder for under-construction" },
    ],
  },
  lap: {
    apiDocs: [
      { label: "CIBIL Credit Report", source: "Krediflo Verification Engine" },
      { label: "PAN Verification", source: "Krediflo Verification Engine" },
      { label: "Bank Statements — 6 months", source: "Account Aggregator" },
      {
        label: "MCA Company & Director Data",
        source: "Krediflo Verification Engine",
      },
    ],
    physicalDocs: [
      { label: "Original Title Deed" },
      { label: "Property Chain / Link Documents", note: "Last 30 years" },
      { label: "Valuation Report", note: "From approved valuer" },
    ],
  },
  business: {
    apiDocs: [
      {
        label: "MCA Director & Company Data",
        source: "Krediflo Verification Engine",
      },
      { label: "CIBIL Credit Report", source: "Krediflo Verification Engine" },
      { label: "Bank Statements — 6 months", source: "Account Aggregator" },
    ],
    physicalDocs: [
      { label: "GST Returns (Last 2 years)" },
      { label: "Audited Financials", note: "Only if turnover > ₹40L" },
    ],
  },
  personal: {
    apiDocs: [
      { label: "CIBIL Credit Report", source: "Krediflo Verification Engine" },
      { label: "PAN Verification", source: "Krediflo Verification Engine" },
      { label: "Bank Statements — 6 months", source: "Account Aggregator" },
    ],
    physicalDocs: [
      { label: "Employment Offer Letter", note: "First-time borrowers only" },
    ],
  },
};

export function DocChecklist({ type }: { type: LoanProductType }) {
  const { apiDocs, physicalDocs } = DOC_DATA[type];
  return (
    <section className="py-20 bg-muted/50">
      <div className="container mx-auto px-4 max-w-3xl">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <p className="section-label mb-3">Document Intelligence</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Your Checklist, Simplified
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            The heavy lifting is done by APIs. You only bring what machines
            can't access.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* API-verified column */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <Card className="border-primary/20 bg-primary/5 h-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-primary flex items-center gap-2 flex-wrap">
                  <ShieldCheck className="w-4 h-4" />
                  Verified via API
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full border border-primary/20 font-bold">
                    AUTO-FETCHED
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-2">
                {apiDocs.map((doc) => (
                  <div key={doc.label} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-foreground line-through decoration-cyan-400 decoration-2">
                        {doc.label}
                      </p>
                      <p className="text-xs text-primary font-medium mt-0.5">
                        ✓ {doc.source}
                      </p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Physical docs column */}
          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <Card className="border-amber-200 dark:border-amber-800/50 bg-amber-50/50 dark:bg-amber-900/10 h-full">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-2 flex-wrap">
                  <FileText className="w-4 h-4" />
                  Physical Documents
                  <span className="text-xs bg-amber-500/20 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded-full border border-amber-300 dark:border-amber-700 font-bold">
                    BRING ORIGINALS
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-2">
                {physicalDocs.map((doc) => (
                  <div key={doc.label} className="flex items-start gap-3">
                    <div className="w-4 h-4 shrink-0 mt-0.5 border-2 border-amber-400 rounded-sm" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {doc.label}
                      </p>
                      {doc.note && (
                        <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                          {doc.note}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground pt-2 border-t border-amber-200 dark:border-amber-800/50 mt-2">
                  Doorstep pickup available — no bank branch visits.
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
