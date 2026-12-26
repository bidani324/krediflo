import { useMemo, useState } from "react";
import { Link } from "wouter";
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Calculator,
  Download,
  PieChart,
  ArrowRight,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ProductKey } from "@/data/site-data";
import {
  amortizationCsv,
  calcMonthlyEmi,
  compareTransfer,
  estimateEligibility,
  formatInr,
  formatCompactInr,
  PRODUCT_META,
} from "@/lib/loan-calculations";

export { formatInr, formatCompactInr } from "@/lib/loan-calculations";

function downloadAmortizationCsv(
  principal: number,
  annualRate: number,
  months: number,
) {
  const blob = new Blob([amortizationCsv(principal, annualRate, months)], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `krediflo-amortization-${months}m.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function SmartEmiCalculator({
  defaultPrincipal = 5000000,
  defaultRate = 8.5,
  defaultTenure = 240,
  maxPrincipal = 50000000,
  maxTenure = 360,
  title = "EMI Calculator",
  description = "Live monthly EMI, total interest breakdown, and downloadable schedule.",
}: {
  defaultPrincipal?: number;
  defaultRate?: number;
  defaultTenure?: number;
  maxPrincipal?: number;
  maxTenure?: number;
  title?: string;
  description?: string;
}) {
  const [principal, setPrincipal] = useState(defaultPrincipal);
  const [rate, setRate] = useState(defaultRate);
  const [tenure, setTenure] = useState(defaultTenure);

  const result = useMemo(
    () => calcMonthlyEmi(principal, rate, tenure),
    [principal, rate, tenure],
  );
  const chartData = [
    { name: "Principal", value: Math.round(principal) },
    { name: "Interest", value: Math.round(result.totalInterest) },
  ];

  return (
    <Card className="shadow-sm border-border h-full flex flex-col">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Calculator className="h-5 w-5 text-primary" /> {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="smart-emi-p">Loan Amount (₹)</Label>
            <Badge variant="secondary" className="font-mono text-xs">
              {formatCompactInr(principal)}
            </Badge>
          </div>
          <Input
            id="smart-emi-p"
            type="number"
            min={10000}
            max={maxPrincipal}
            value={principal}
            onChange={(e) =>
              setPrincipal(Math.max(0, Number(e.target.value) || 0))
            }
            className="font-mono"
          />
          <Slider
            min={50000}
            max={maxPrincipal}
            step={50000}
            value={[Math.min(Math.max(principal, 50000), maxPrincipal)]}
            onValueChange={([v]) => setPrincipal(v)}
            aria-label="Loan Amount Slider"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="smart-emi-r">Interest Rate (% p.a.)</Label>
              <span className="text-xs font-mono font-semibold text-foreground">
                {rate.toFixed(2)}%
              </span>
            </div>
            <Input
              id="smart-emi-r"
              type="number"
              step="0.05"
              min={1}
              max={36}
              value={rate}
              onChange={(e) =>
                setRate(Math.max(0, Number(e.target.value) || 0))
              }
              className="font-mono"
            />
            <Slider
              min={6}
              max={24}
              step={0.1}
              value={[Math.min(Math.max(rate, 6), 24)]}
              onValueChange={([v]) => setRate(Number(v.toFixed(2)))}
              aria-label="Interest Rate Slider"
            />
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label htmlFor="smart-emi-t">Tenure (Months)</Label>
              <span className="text-xs font-mono font-semibold text-foreground">
                {(tenure / 12).toFixed(1)} yrs
              </span>
            </div>
            <Input
              id="smart-emi-t"
              type="number"
              min={6}
              max={maxTenure}
              value={tenure}
              onChange={(e) =>
                setTenure(Math.max(1, Number(e.target.value) || 1))
              }
              className="font-mono"
            />
            <Slider
              min={12}
              max={maxTenure}
              step={6}
              value={[Math.min(Math.max(tenure, 12), maxTenure)]}
              onValueChange={([v]) => setTenure(v)}
              aria-label="Tenure Slider"
            />
          </div>
        </div>

        <div className="mt-auto grid grid-cols-1 sm:grid-cols-[1fr_128px] gap-4 items-center p-4 rounded-xl bg-muted/50 border border-border">
          <div className="space-y-2.5">
            <div>
              <p className="text-xs text-muted-foreground">Monthly EMI</p>
              <p className="text-2xl font-bold font-mono text-primary">
                {formatInr(result.emi)}
              </p>
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Total Interest</p>
                <p className="font-mono font-semibold text-foreground">
                  {formatInr(result.totalInterest)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Total Payable</p>
                <p className="font-mono font-semibold text-foreground">
                  {formatInr(result.totalPayment)}
                </p>
              </div>
            </div>
          </div>

          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={32}
                  outerRadius={50}
                  paddingAngle={2}
                >
                  <Cell fill="hsl(var(--chart-1))" />
                  <Cell fill="hsl(var(--chart-4))" />
                </Pie>
                <Tooltip formatter={(val: number) => formatInr(val)} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: "hsl(var(--chart-1))" }}
              />{" "}
              Principal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: "hsl(var(--chart-4))" }}
              />{" "}
              Interest
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => downloadAmortizationCsv(principal, rate, tenure)}
          >
            <Download className="w-3.5 h-3.5" /> Download CSV
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function SmartBalanceTransferCalculator({
  defaultPrincipal = 5000000,
  defaultCurrentRate = 9.5,
  defaultNewRate = 8.4,
  defaultTenure = 240,
  defaultFee = 10000,
}: {
  defaultPrincipal?: number;
  defaultCurrentRate?: number;
  defaultNewRate?: number;
  defaultTenure?: number;
  defaultFee?: number;
}) {
  const [principal, setPrincipal] = useState(defaultPrincipal);
  const [currentRate, setCurrentRate] = useState(defaultCurrentRate);
  const [newRate, setNewRate] = useState(defaultNewRate);
  const [tenure, setTenure] = useState(defaultTenure);
  const [fee, setFee] = useState(defaultFee);

  const stats = useMemo(
    () => compareTransfer(principal, currentRate, newRate, tenure, fee),
    [principal, currentRate, newRate, tenure, fee],
  );

  return (
    <Card className="shadow-sm border-border h-full flex flex-col">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <PieChart className="h-5 w-5 text-primary" /> Balance Transfer ROI
        </CardTitle>
        <CardDescription>
          Instant savings analysis with editable processing/switching fees.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-5">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <Label htmlFor="smart-bt-p">Outstanding Principal (₹)</Label>
            <Badge variant="secondary" className="font-mono text-xs">
              {formatCompactInr(principal)}
            </Badge>
          </div>
          <Input
            id="smart-bt-p"
            type="number"
            min={50000}
            value={principal}
            onChange={(e) =>
              setPrincipal(Math.max(0, Number(e.target.value) || 0))
            }
            className="font-mono"
          />
          <Slider
            min={100000}
            max={50000000}
            step={100000}
            value={[Math.min(Math.max(principal, 100000), 50000000)]}
            onValueChange={([v]) => setPrincipal(v)}
            aria-label="Outstanding Principal Slider"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-cr" className="text-xs">
              Current (%)
            </Label>
            <Input
              id="smart-bt-cr"
              type="number"
              step="0.05"
              value={currentRate}
              onChange={(e) =>
                setCurrentRate(Math.max(0, Number(e.target.value) || 0))
              }
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-nr" className="text-xs">
              New (%)
            </Label>
            <Input
              id="smart-bt-nr"
              type="number"
              step="0.05"
              value={newRate}
              onChange={(e) =>
                setNewRate(Math.max(0, Number(e.target.value) || 0))
              }
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-t" className="text-xs">
              Months Left
            </Label>
            <Input
              id="smart-bt-t"
              type="number"
              min={6}
              max={360}
              value={tenure}
              onChange={(e) =>
                setTenure(Math.max(1, Number(e.target.value) || 1))
              }
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-fee" className="text-xs">
              Fees (₹)
            </Label>
            <Input
              id="smart-bt-fee"
              type="number"
              min={0}
              step={1000}
              value={fee}
              onChange={(e) => setFee(Math.max(0, Number(e.target.value) || 0))}
              className="font-mono"
            />
          </div>
        </div>

        <div className="mt-auto p-4 rounded-xl bg-muted/50 border border-border space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-xs text-muted-foreground">
                Net Savings (After {formatInr(fee)} fee)
              </p>
              <p
                className={`text-2xl font-bold font-mono ${stats.worth ? "text-primary" : "text-destructive"}`}
              >
                {stats.netSavings < 0 ? "-" : ""}
                {formatInr(Math.abs(stats.netSavings))}
              </p>
            </div>
            <Badge
              variant={stats.worth ? "secondary" : "destructive"}
              className={
                stats.worth
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                  : ""
              }
            >
              {stats.worth ? "✓ Recommended" : "✗ Not Recommended"}
            </Badge>
          </div>

          <Separator />

          <div className="grid grid-cols-3 gap-2 text-xs">
            <div>
              <p className="text-muted-foreground">Monthly Saving</p>
              <p className="font-mono font-semibold text-foreground">
                {formatInr(Math.max(0, stats.monthlySavings))}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Break-even</p>
              <p className="font-semibold text-foreground">
                {stats.breakEvenMonths ? `${stats.breakEvenMonths} mo` : "—"}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">New EMI</p>
              <p className="font-mono font-semibold text-foreground">
                {formatInr(stats.newEmi)}
              </p>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Includes your editable switching/processing fee ({formatInr(fee)}).
          Remember to add state MODT/legal fees if applicable.
        </p>
      </CardContent>
    </Card>
  );
}

export function QuickEligibilityEstimator() {
  const [product, setProduct] = useState<ProductKey>("home");
  const [income, setIncome] = useState(125000);
  const [existingEmi, setExistingEmi] = useState(15000);
  const meta = PRODUCT_META[product];

  const estimate = useMemo(
    () => estimateEligibility(income, existingEmi, meta),
    [income, existingEmi, meta],
  );

  return (
    <section
      id="eligibility"
      className="py-20 bg-muted/30 border-y border-border/60 scroll-mt-16"
    >
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-8 space-y-3">
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-[hsl(var(--kf-peacock))]">
            <ShieldCheck className="size-4" aria-hidden /> No impact on your
            CIBIL score
          </p>
          <h2 className="kf-display text-foreground">
            How much could you borrow?
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto text-base md:text-lg">
            Get an estimate on this device. You don’t need to sign in or share
            your PAN.
          </p>
        </div>

        <Card className="border-border">
          <CardContent className="grid grid-cols-1 p-2 lg:grid-cols-5">
            <div className="min-w-0 lg:col-span-3 space-y-6 p-3 sm:p-7 my-auto">
              <Tabs
                value={product}
                onValueChange={(v) => setProduct(v as ProductKey)}
              >
                <TabsList
                  aria-label="Loan type"
                  className="grid grid-cols-2 sm:grid-cols-4 h-auto w-full p-1"
                >
                  {(Object.keys(PRODUCT_META) as ProductKey[]).map((key) => (
                    <TabsTrigger
                      key={key}
                      value={key}
                      className="text-sm px-1 py-2"
                    >
                      {PRODUCT_META[key].label.replace(
                        "Loan Against Property",
                        "LAP",
                      )}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap justify-between items-center gap-1 text-xs">
                    <Label htmlFor="qe-income">
                      Monthly income / surplus (₹)
                    </Label>
                    <span className="font-mono font-semibold text-primary">
                      {formatInr(income)}
                    </span>
                  </div>
                  <Input
                    id="qe-income"
                    type="number"
                    min={10000}
                    step={5000}
                    value={income}
                    onChange={(e) =>
                      setIncome(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap justify-between items-center gap-1 text-xs">
                    <Label htmlFor="qe-emi">Existing monthly EMIs (₹)</Label>
                    <span className="font-mono text-muted-foreground">
                      {formatInr(existingEmi)}
                    </span>
                  </div>
                  <Input
                    id="qe-emi"
                    type="number"
                    min={0}
                    step={1000}
                    value={existingEmi}
                    onChange={(e) =>
                      setExistingEmi(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="font-mono"
                  />
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This estimate allows up to {Math.round(meta.foir * 100)}% of
                your income for EMIs, including existing payments. It assumes a{" "}
                {meta.tenure / 12}-year loan at {meta.rate}% interest per year.
              </p>
            </div>

            <div className="kf-step-band lg:col-span-2 rounded-lg p-5 sm:p-7 space-y-4">
              <div>
                <p className="text-base">Estimated loan amount</p>
                <p
                  aria-live="polite"
                  className="text-3xl sm:text-4xl font-semibold font-mono text-[hsl(var(--kf-marigold))] mt-1"
                >
                  {estimate.maxLoan > 0
                    ? formatCompactInr(estimate.maxLoan)
                    : "₹0"}
                </p>
              </div>
              <Separator className="bg-white/20" />
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="opacity-80">Available for EMI</p>
                  <p className="font-mono font-semibold">
                    {formatInr(estimate.maxEmiCapacity)}
                  </p>
                </div>
                <div>
                  <p className="opacity-80">Rate range</p>
                  <p className="font-semibold">{meta.rateBand}</p>
                </div>
              </div>
              <p className="text-sm flex items-center gap-1.5 font-medium">
                <Zap className="w-3.5 h-3.5" />
                {estimate.lenders > 0
                  ? `Matches ~${estimate.lenders}+ partner lenders`
                  : "Adjust income or existing EMIs to view matches"}
              </p>
              <Button
                asChild
                className="w-full bg-[hsl(var(--kf-marigold))] text-[hsl(293_52%_13%)] hover:bg-amber-300 focus-visible:ring-amber-300"
              >
                <Link href="/apply">
                  Start application <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
