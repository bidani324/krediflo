import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useCalculateEmi } from "@workspace/api-client-react";

export function LTVEstimator() {
  const [propertyValue, setPropertyValue] = useState("8000000");
  const [propType, setPropType] = useState<"residential" | "commercial">(
    "residential",
  );
  const [tenure, setTenure] = useState("120");
  const calculateEmi = useCalculateEmi();

  const ltv = propType === "residential" ? 0.7 : 0.6;
  const maxLoan = Math.floor(Number(propertyValue) * ltv);

  const fmt = (v: number) => {
    if (v >= 10_000_000) return `₹${(v / 10_000_000).toFixed(2)} Cr`;
    if (v >= 100_000) return `₹${(v / 100_000).toFixed(2)} L`;
    return `₹${v.toLocaleString("en-IN")}`;
  };

  const handleEstimate = () => {
    if (maxLoan > 0 && Number(tenure) > 0) {
      calculateEmi.mutate({
        data: {
          principal: maxLoan,
          interestRate: 9.5,
          tenureMonths: Number(tenure),
        },
      });
    }
  };

  return (
    <section
      id="ltv-estimator"
      className="py-16 md:py-20 bg-background scroll-mt-20"
    >
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <p className="section-label mb-3">Capital Unlock Estimator</p>
          <h2 className="text-3xl md:text-2xl sm:text-4xl font-bold mb-4">
            How Much Can Your Property Unlock?
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Residential up to <strong className="text-primary">70% LTV</strong>,
            commercial up to{" "}
            <strong className="text-amber-600 dark:text-amber-700 dark:text-amber-300">
              60% LTV
            </strong>
            . Enter your property value below.
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto">
          <Card className="shadow-sm border-border/60">
            <CardContent className="p-4 md:p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-7">
                <div className="md:col-span-2">
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    Property Market Value (₹)
                  </Label>
                  <Input
                    type="number"
                    value={propertyValue}
                    onChange={(e) => setPropertyValue(e.target.value)}
                    className="h-11 text-lg font-mono"
                    placeholder="e.g. 8000000"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    Property Type
                  </Label>
                  <div className="flex gap-2 h-11">
                    {(
                      [
                        { key: "residential", label: "Residential" },
                        { key: "commercial", label: "Commercial" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setPropType(t.key)}
                        className={`flex-1 rounded-lg border text-xs font-semibold transition-all ${propType === t.key ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:border-primary"}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* LTV Gauge */}
              <div className="mb-7 p-6 rounded-2xl bg-muted/80 border relative overflow-hidden">
                <div className="relative z-10">
                  <div className="flex justify-between items-end mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">
                        Maximum Loan Eligibility
                      </p>
                      <p className="text-2xl sm:text-4xl font-bold text-primary tabular-nums">
                        {fmt(maxLoan)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground mb-1">
                        LTV Ratio
                      </p>
                      <p className="text-2xl font-bold text-amber-700 dark:text-amber-300">
                        {(ltv * 100).toFixed(0)}%
                      </p>
                    </div>
                  </div>
                  <div className="w-full bg-border rounded-full h-3">
                    <div
                      className="h-3 rounded-full bg-gradient-to-r from-primary/70 to-primary transition-all duration-700"
                      style={{ width: `${ltv * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {propType === "residential"
                      ? "Up to 70% LTV for residential"
                      : "Up to 60% LTV for commercial"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div className="md:col-span-2">
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    Desired Tenure (Months)
                  </Label>
                  <Input
                    type="number"
                    value={tenure}
                    onChange={(e) => setTenure(e.target.value)}
                    className="h-11"
                  />
                </div>
                <Button
                  onClick={handleEstimate}
                  disabled={calculateEmi.isPending}
                  className="h-11 font-bold"
                >
                  {calculateEmi.isPending ? "Calculating…" : "Estimate EMI"}
                </Button>
              </div>

              {calculateEmi.data && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 grid grid-cols-2 gap-4"
                >
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 text-center">
                    <p className="text-xs text-muted-foreground mb-1">
                      Monthly EMI
                    </p>
                    <p className="text-2xl font-bold text-primary tabular-nums">
                      ₹{calculateEmi.data.emi.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/50 text-center">
                    <p className="text-xs text-muted-foreground mb-1">
                      Total Interest
                    </p>
                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-700 dark:text-amber-300 font-mono">
                      ₹{calculateEmi.data.totalInterest.toLocaleString("en-IN")}
                    </p>
                  </div>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
