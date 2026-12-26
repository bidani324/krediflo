import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCalculateBalanceTransfer } from "@workspace/api-client-react";

export function LBTCalculator({
  defaultNewRate = "8.5",
  anchor = "balance-transfer",
  focusLabel = "Tenure Reduction",
}: {
  defaultNewRate?: string;
  anchor?: string;
  focusLabel?: string;
}) {
  const [principal, setPrincipal] = useState("5000000");
  const [currentRate, setCurrentRate] = useState("10.5");
  const [newRate, setNewRate] = useState(defaultNewRate);
  const [tenure, setTenure] = useState("180");
  const calculateBt = useCalculateBalanceTransfer();

  const handleCalc = () => {
    calculateBt.mutate({
      data: {
        currentPrincipal: Number(principal),
        currentRate: Number(currentRate),
        newRate: Number(newRate),
        remainingTenureMonths: Number(tenure),
        processingFee: 10000,
      },
    });
  };

  const saved = calculateBt.data;

  return (
    <section id={anchor} className="py-16 md:py-20 bg-background scroll-mt-20">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <p className="section-label mb-3">Smart Savings Suite</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Balance Transfer Calculator
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Focused on{" "}
            <span className="text-primary font-semibold">{focusLabel}</span>.
            See exactly how much you save switching to a Krediflo partner bank.
          </p>
        </motion.div>

        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-0 rounded-2xl overflow-hidden border border-border shadow-xl">
            {/* Left: Current Loan */}
            <div className="bg-muted/50 p-4 sm:p-8 border-b md:border-b-0 md:border-r border-border">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-2 h-2 rounded-full bg-red-400" />
                <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                  Your Current Loan
                </p>
              </div>
              <div className="space-y-5">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    Outstanding Principal (₹)
                  </Label>
                  <Input
                    type="number"
                    value={principal}
                    onChange={(e) => setPrincipal(e.target.value)}
                    className="h-11 font-mono"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    Current Interest Rate (% p.a.)
                  </Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={currentRate}
                    onChange={(e) => setCurrentRate(e.target.value)}
                    className="h-11 border-red-200 dark:border-red-900/40 focus-visible:ring-red-400 font-mono"
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    Remaining Tenure (Months)
                  </Label>
                  <Input
                    type="number"
                    value={tenure}
                    onChange={(e) => setTenure(e.target.value)}
                    className="h-11 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Right: Krediflo Offer */}
            <div className="bg-card p-4 sm:p-8">
              <div className="flex items-center gap-2 mb-6">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <p className="text-xs font-bold uppercase tracking-widest text-primary">
                  Krediflo Offer
                </p>
              </div>
              <div className="space-y-5">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1.5 block">
                    New Interest Rate (% p.a.)
                  </Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    className="h-11 border-primary/20 focus-visible:ring-primary/20 font-mono"
                  />
                  <p className="text-xs text-primary mt-1.5 font-semibold">
                    ★ Best rate from 40+ partner banks
                  </p>
                </div>

                <Button
                  onClick={handleCalc}
                  disabled={calculateBt.isPending}
                  className="w-full h-11 font-bold shadow-sm "
                >
                  {calculateBt.isPending
                    ? "Analyzing…"
                    : "Calculate My Savings →"}
                </Button>

                {saved && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-muted-foreground">
                          Total Interest Saved
                        </span>
                        <span
                          className={`text-xl font-bold font-mono ${saved.worthTransferring ? "text-primary" : "text-red-500"}`}
                        >
                          ₹
                          {Math.abs(saved.netSavingsAfterFees).toLocaleString(
                            "en-IN",
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">
                          Break-even
                        </span>
                        <span className="font-semibold">
                          {saved.breakEvenMonths} months
                        </span>
                      </div>
                    </div>
                    <div
                      className={`text-center text-sm font-bold py-2.5 rounded-xl ${saved.worthTransferring ? "bg-primary/10 text-primary border border-primary/20" : "bg-red-500/10 text-red-600 border border-red-200 dark:border-red-900"}`}
                    >
                      {saved.worthTransferring
                        ? "✓ Transfer Recommended"
                        : "✗ Not Recommended at This Rate"}
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-4">
            ₹10,000 processing fee included in calculations. Actual rate subject
            to credit profile.
          </p>
        </div>
      </div>
    </section>
  );
}
