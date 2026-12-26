import { useState } from "react";
import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

export function EligibilityMeter({ type }: { type: "business" | "personal" }) {
  const isBusiness = type === "business";
  const [income, setIncome] = useState(isBusiness ? "200000" : "75000");
  const [empType, setEmpType] = useState<"salaried" | "self-employed">(
    "salaried",
  );
  const [vintage, setVintage] = useState("3");
  const [score, setScore] = useState<number | null>(null);
  const [maxLoan, setMaxLoan] = useState<number | null>(null);

  const handleCheck = () => {
    const inc = Number(income);
    if (!inc) return;
    let pct = 60;
    if (isBusiness) {
      const v = Number(vintage);
      pct = v >= 5 ? 90 : v >= 3 ? 75 : v >= 1 ? 55 : 30;
      if (inc >= 500000) pct = Math.min(100, pct + 10);
      setMaxLoan(Math.floor((inc * (v >= 3 ? 12 : 8) * pct) / 100));
    } else {
      if (empType === "salaried") {
        pct = inc >= 150000 ? 92 : inc >= 75000 ? 80 : inc >= 40000 ? 65 : 45;
      } else {
        pct = inc >= 200000 ? 85 : inc >= 100000 ? 70 : 50;
      }
      setMaxLoan(Math.floor((inc * 24 * pct) / 100));
    }
    setScore(pct);
  };

  const sc = score ?? 0;
  const col = sc >= 80 ? "cyan" : sc >= 55 ? "amber" : "red";
  const styles = {
    cyan: {
      bar: "from-primary/70 to-primary",
      text: "text-primary",
      ring: "bg-primary/10 border-primary/20",
    },
    amber: {
      bar: "from-amber-600 to-amber-400",
      text: "text-amber-700 dark:text-amber-300",
      ring: "bg-amber-500/10 border-amber-500/30",
    },
    red: {
      bar: "from-red-700 to-red-500",
      text: "text-red-700 dark:text-red-300",
      ring: "bg-red-500/10 border-red-500/30",
    },
  }[col];

  const fmt = (v: number) => {
    if (v >= 10_000_000) return `₹${(v / 10_000_000).toFixed(2)} Cr`;
    if (v >= 100_000) return `₹${(v / 100_000).toFixed(1)} L`;
    return `₹${v.toLocaleString("en-IN")}`;
  };

  return (
    <section
      id="eligibility-engine"
      className="py-16 md:py-20 bg-muted/50 scroll-mt-20"
    >
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <p className="text-xs font-semibold tracking-widest uppercase text-primary mb-3">
            Eligibility Engine
          </p>
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            {isBusiness
              ? "Check Your Business Loan Eligibility"
              : "Instant Eligibility Check"}
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {isBusiness
              ? "Monthly revenue + business vintage — our engine models your max loan in seconds (no credit score impact)."
              : "Enter your income. Indicative estimate runs locally — zero CIBIL pull required."}
          </p>
        </motion.div>

        <div className="max-w-2xl mx-auto">
          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-4 md:p-8">
              <div className="space-y-5 mb-6">
                {isBusiness ? (
                  <>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">
                        Monthly Revenue (₹)
                      </Label>
                      <Input
                        type="number"
                        value={income}
                        onChange={(e) => setIncome(e.target.value)}
                        className="h-11 bg-background border-input text-foreground placeholder:text-muted-foreground font-mono"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">
                        Business Vintage (years)
                      </Label>
                      <div className="flex gap-2">
                        {[
                          ["1", "1"],
                          ["2", "2"],
                          ["3", "3"],
                          ["5", "5"],
                          ["7+", "7"],
                        ].map(([label, val]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setVintage(val)}
                            className={`flex-1 h-11 rounded-lg border text-sm font-semibold transition-all ${vintage === val ? "bg-primary text-primary-foreground border-primary" : "border-input text-muted-foreground hover:border-cyan-600"}`}
                          >
                            {label}y
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">
                        Monthly Net Income (₹)
                      </Label>
                      <Input
                        type="number"
                        value={income}
                        onChange={(e) => setIncome(e.target.value)}
                        className="h-11 bg-background border-input text-foreground font-mono"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground mb-1.5 block">
                        Employment Type
                      </Label>
                      <div className="flex gap-2">
                        {(
                          [
                            { key: "salaried", label: "Salaried" },
                            { key: "self-employed", label: "Self-Employed" },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => setEmpType(t.key)}
                            className={`flex-1 h-11 rounded-lg border text-sm font-semibold transition-all ${empType === t.key ? "bg-primary text-primary-foreground border-primary" : "border-input text-muted-foreground hover:border-cyan-600"}`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      {empType === "self-employed" && (
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-[11px] text-amber-700 dark:text-amber-300 mt-2 font-medium"
                        >
                          Self-employed: ITR + banking verification (with your
                          consent during application)
                        </motion.p>
                      )}
                    </div>
                  </>
                )}
              </div>

              <Button
                onClick={handleCheck}
                className="w-full h-12 font-bold text-base gap-2 shadow-sm  mb-6"
              >
                <Zap className="w-4 h-4" />
                {isBusiness
                  ? "Check Business Eligibility"
                  : "Check My Eligibility Instantly"}
              </Button>

              {/* Score bar */}
              <div
                className={`rounded-2xl p-6 border transition-all duration-500 ${score !== null ? styles.ring : "bg-muted border-border"}`}
              >
                <div className="flex justify-between items-center mb-3">
                  <p className="text-xs text-muted-foreground font-medium">
                    Eligibility Score
                  </p>
                  <p
                    className={`text-3xl font-bold font-mono tabular-nums transition-all ${styles.text}`}
                  >
                    {score !== null ? `${score}%` : "—"}
                  </p>
                </div>
                <div className="w-full bg-border rounded-full h-4 overflow-hidden mb-4">
                  <div
                    className={`h-4 rounded-full bg-gradient-to-r ${styles.bar} transition-all duration-1000 ease-out`}
                    style={{ width: `${sc}%` }}
                  />
                </div>
                {score !== null && maxLoan !== null ? (
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Est. Max Loan
                      </p>
                      <p
                        className={`text-2xl font-bold font-mono ${styles.text}`}
                      >
                        {fmt(maxLoan)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">
                        Krediflo rate
                      </p>
                      <p className="text-xs text-foreground font-semibold">
                        {isBusiness ? "11.00% p.a. →" : "10.50% p.a. →"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center">
                    Enter your details above to see eligibility
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
