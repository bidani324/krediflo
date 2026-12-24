import { useMemo, useState } from "react";
import { Link } from "wouter";
import { PieChart as RePieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { Calculator, Download, PieChart, ArrowRight, ShieldCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProductKey } from "@/data/site-data";

export function formatInr(amount: number): string {
  return `₹${Math.round(Number.isFinite(amount) ? amount : 0).toLocaleString("en-IN")}`;
}

export function formatCompactInr(amount: number): string {
  if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(2)} L`;
  return formatInr(amount);
}

function calcMonthlyEmi(principal: number, annualRate: number, months: number) {
  if (principal <= 0 || months <= 0) return { emi: 0, totalPayment: 0, totalInterest: 0 };
  const r = annualRate / 12 / 100;
  if (r <= 0) {
    const emi = principal / months;
    return { emi, totalPayment: principal, totalInterest: 0 };
  }
  const factor = Math.pow(1 + r, months);
  const emi = (principal * r * factor) / (factor - 1);
  const totalPayment = emi * months;
  return { emi, totalPayment, totalInterest: Math.max(0, totalPayment - principal) };
}

function downloadAmortizationCsv(principal: number, annualRate: number, months: number) {
  const { emi } = calcMonthlyEmi(principal, annualRate, months);
  const r = annualRate / 12 / 100;
  let balance = principal;
  const rows = ["Month,Opening Balance,EMI,Principal,Interest,Closing Balance"];
  for (let m = 1; m <= months; m++) {
    const interest = r > 0 ? balance * r : 0;
    const principalPaid = Math.min(balance, emi - interest);
    const closing = Math.max(0, balance - principalPaid);
    rows.push(
      [m, balance.toFixed(0), emi.toFixed(0), principalPaid.toFixed(0), interest.toFixed(0), closing.toFixed(0)].join(","),
    );
    balance = closing;
  }
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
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

  const result = useMemo(() => calcMonthlyEmi(principal, rate, tenure), [principal, rate, tenure]);
  const chartData = [
    { name: "Principal", value: Math.round(principal) },
    { name: "Interest", value: Math.round(result.totalInterest) },
  ];

  return (
    <Card className="shadow-sm border-border/60 h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-cyan-500" /> {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="smart-emi-p">Loan Amount (₹)</Label>
            <span className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400">
              {formatCompactInr(principal)}
            </span>
          </div>
          <Input
            id="smart-emi-p"
            type="number"
            min={10000}
            max={maxPrincipal}
            value={principal}
            onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value) || 0))}
            className="font-mono"
          />
          <input
            type="range"
            min={50000}
            max={maxPrincipal}
            step={50000}
            value={Math.min(Math.max(principal, 50000), maxPrincipal)}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            aria-label="Loan Amount Slider"
            className="w-full accent-cyan-500 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="smart-emi-r">Interest Rate (% p.a.)</Label>
              <span className="text-xs font-mono font-semibold">{rate.toFixed(2)}%</span>
            </div>
            <Input
              id="smart-emi-r"
              type="number"
              step="0.05"
              min={1}
              max={36}
              value={rate}
              onChange={(e) => setRate(Math.max(0, Number(e.target.value) || 0))}
              className="font-mono"
            />
            <input
              type="range"
              min={6}
              max={24}
              step={0.1}
              value={Math.min(Math.max(rate, 6), 24)}
              onChange={(e) => setRate(Number(e.target.value))}
              aria-label="Interest Rate Slider"
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="smart-emi-t">Tenure (Months)</Label>
              <span className="text-xs font-mono font-semibold">{(tenure / 12).toFixed(1)} yrs</span>
            </div>
            <Input
              id="smart-emi-t"
              type="number"
              min={6}
              max={maxTenure}
              value={tenure}
              onChange={(e) => setTenure(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono"
            />
            <input
              type="range"
              min={12}
              max={maxTenure}
              step={6}
              value={Math.min(Math.max(tenure, 12), maxTenure)}
              onChange={(e) => setTenure(Number(e.target.value))}
              aria-label="Tenure Slider"
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="mt-auto grid grid-cols-1 sm:grid-cols-2 gap-4 items-center p-4 rounded-xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-100 dark:border-cyan-900/30">
          <div className="space-y-2">
            <div>
              <p className="text-xs text-muted-foreground">Monthly EMI</p>
              <p className="text-2xl font-bold font-mono text-cyan-700 dark:text-cyan-400">
                {formatInr(result.emi)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Total Interest</p>
                <p className="font-mono font-semibold">{formatInr(result.totalInterest)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Total Payable</p>
                <p className="font-mono font-semibold">{formatInr(result.totalPayment)}</p>
              </div>
            </div>
          </div>

          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={32} outerRadius={50} paddingAngle={2}>
                  <Cell fill="#06b6d4" />
                  <Cell fill="#f59e0b" />
                </Pie>
                <Tooltip formatter={(val: number) => formatInr(val)} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Principal</span>
            <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Interest</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => downloadAmortizationCsv(principal, rate, tenure)}
          >
            <Download className="w-3.5 h-3.5" /> CSV Schedule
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

  const stats = useMemo(() => {
    const oldCalc = calcMonthlyEmi(principal, currentRate, tenure);
    const newCalc = calcMonthlyEmi(principal, newRate, tenure);
    const monthlySavings = oldCalc.emi - newCalc.emi;
    const grossSavings = oldCalc.totalInterest - newCalc.totalInterest;
    const netSavings = grossSavings - fee;
    const breakEvenMonths = monthlySavings > 0 ? Math.ceil(fee / monthlySavings) : null;
    return {
      oldEmi: oldCalc.emi,
      newEmi: newCalc.emi,
      monthlySavings,
      grossSavings,
      netSavings,
      breakEvenMonths,
      worth: netSavings > 0,
    };
  }, [principal, currentRate, newRate, tenure, fee]);

  return (
    <Card className="shadow-sm border-border/60 h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PieChart className="h-5 w-5 text-cyan-500" /> Balance Transfer ROI
        </CardTitle>
        <CardDescription>Instant savings analysis with editable processing/switching fees.</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-5">
        <div className="space-y-2">
          <div className="flex justify-between">
            <Label htmlFor="smart-bt-p">Outstanding Principal (₹)</Label>
            <span className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400">
              {formatCompactInr(principal)}
            </span>
          </div>
          <Input
            id="smart-bt-p"
            type="number"
            min={50000}
            value={principal}
            onChange={(e) => setPrincipal(Math.max(0, Number(e.target.value) || 0))}
            className="font-mono"
          />
          <input
            type="range"
            min={100000}
            max={50000000}
            step={100000}
            value={Math.min(Math.max(principal, 100000), 50000000)}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            aria-label="Outstanding Principal Slider"
            className="w-full accent-cyan-500 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-cr" className="text-xs">Current (%)</Label>
            <Input
              id="smart-bt-cr"
              type="number"
              step="0.05"
              value={currentRate}
              onChange={(e) => setCurrentRate(Math.max(0, Number(e.target.value) || 0))}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-nr" className="text-xs">New (%)</Label>
            <Input
              id="smart-bt-nr"
              type="number"
              step="0.05"
              value={newRate}
              onChange={(e) => setNewRate(Math.max(0, Number(e.target.value) || 0))}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-t" className="text-xs">Months Left</Label>
            <Input
              id="smart-bt-t"
              type="number"
              min={6}
              max={360}
              value={tenure}
              onChange={(e) => setTenure(Math.max(1, Number(e.target.value) || 1))}
              className="font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="smart-bt-fee" className="text-xs">Fees (₹)</Label>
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

        <div className="mt-auto p-4 rounded-xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-100 dark:border-cyan-900/30 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Net Savings (After {formatInr(fee)} fee)</p>
              <p className={`text-2xl font-bold font-mono ${stats.worth ? "text-cyan-700 dark:text-cyan-400" : "text-red-600 dark:text-red-400"}`}>
                {stats.netSavings < 0 ? "-" : ""}{formatInr(Math.abs(stats.netSavings))}
              </p>
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
              stats.worth
                ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30"
            }`}>
              {stats.worth ? "✓ Recommended" : "✗ Not Recommended"}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-cyan-200/60 dark:border-cyan-900/40 text-xs">
            <div>
              <p className="text-muted-foreground">Monthly Saving</p>
              <p className="font-mono font-semibold">{formatInr(Math.max(0, stats.monthlySavings))}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Break-even</p>
              <p className="font-semibold">{stats.breakEvenMonths ? `${stats.breakEvenMonths} mo` : "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">New EMI</p>
              <p className="font-mono font-semibold">{formatInr(stats.newEmi)}</p>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Includes your editable switching/processing fee ({formatInr(fee)}). Remember to add state MODT/legal fees if applicable.
        </p>
      </CardContent>
    </Card>
  );
}

const PRODUCT_META: Record<ProductKey, { label: string; rate: number; tenure: number; foir: number; rateBand: string; lenders: number }> = {
  home:     { label: "Home Loan",             rate: 8.5,  tenure: 240, foir: 0.55, rateBand: "8.40% – 10.50%", lenders: 10 },
  lap:      { label: "Loan Against Property", rate: 9.5,  tenure: 180, foir: 0.55, rateBand: "9.00% – 12.75%", lenders: 12 },
  business: { label: "Business Loan",         rate: 12.5, tenure: 36,  foir: 0.45, rateBand: "11.00% – 18.50%", lenders: 11 },
  personal: { label: "Personal Loan",         rate: 11.5, tenure: 48,  foir: 0.50, rateBand: "10.50% – 17.50%", lenders: 12 },
};

export function QuickEligibilityEstimator() {
  const [product, setProduct] = useState<ProductKey>("home");
  const [income, setIncome] = useState(125000);
  const [existingEmi, setExistingEmi] = useState(15000);
  const meta = PRODUCT_META[product];

  const estimate = useMemo(() => {
    const maxEmiCapacity = Math.max(0, income * meta.foir - existingEmi);
    const r = meta.rate / 12 / 100;
    const factor = Math.pow(1 + r, meta.tenure);
    const maxLoan = maxEmiCapacity > 0 ? Math.floor((maxEmiCapacity * (factor - 1)) / (r * factor)) : 0;
    return {
      maxEmiCapacity,
      maxLoan,
      lenders: maxLoan >= 100000 ? meta.lenders : 0,
    };
  }, [income, existingEmi, meta]);

  return (
    <section id="eligibility" className="py-20 bg-[#040f1f] border-y border-cyan-900/30 scroll-mt-16">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-medium mb-3">
            <ShieldCheck className="w-3.5 h-3.5" /> Zero CIBIL Impact · Runs Locally
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
            Instant Pre-Login Eligibility Estimator
          </h2>
          <p className="text-slate-300 max-w-xl mx-auto text-sm md:text-base">
            Check your indicative loan capacity before creating an account or sharing your PAN.
          </p>
        </div>

        <Card className="border-slate-800 bg-slate-900/70 text-white shadow-2xl">
          <CardContent className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-5 gap-8 items-center">
            <div className="lg:col-span-3 space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(PRODUCT_META) as ProductKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setProduct(key)}
                    className={`h-10 rounded-lg border text-xs font-semibold transition-all ${
                      product === key
                        ? "bg-cyan-400 text-slate-950 border-cyan-400"
                        : "border-slate-700 text-slate-300 hover:border-cyan-500/60"
                    }`}
                  >
                    {PRODUCT_META[key].label.replace("Loan Against Property", "LAP")}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label htmlFor="qe-income" className="text-slate-300">Monthly Income / Surplus (₹)</Label>
                    <span className="font-mono text-cyan-400">{formatInr(income)}</span>
                  </div>
                  <Input
                    id="qe-income"
                    type="number"
                    min={10000}
                    step={5000}
                    value={income}
                    onChange={(e) => setIncome(Math.max(0, Number(e.target.value) || 0))}
                    className="bg-slate-800 border-slate-700 text-white font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label htmlFor="qe-emi" className="text-slate-300">Existing Monthly EMIs (₹)</Label>
                    <span className="font-mono text-slate-300">{formatInr(existingEmi)}</span>
                  </div>
                  <Input
                    id="qe-emi"
                    type="number"
                    min={0}
                    step={1000}
                    value={existingEmi}
                    onChange={(e) => setExistingEmi(Math.max(0, Number(e.target.value) || 0))}
                    className="bg-slate-800 border-slate-700 text-white font-mono"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-400">
                Calculated using a standard {Math.round(meta.foir * 100)}% FOIR ratio over {meta.tenure / 12} years at an indicative {meta.rate}% p.a. No credit pull is performed.
              </p>
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-cyan-500/30 bg-[#030d1a] p-6 space-y-4">
              <div>
                <p className="text-xs text-slate-400">Indicative Eligibility</p>
                <p className="text-3xl sm:text-4xl font-bold font-mono text-cyan-400 mt-1">
                  {estimate.maxLoan > 0 ? formatCompactInr(estimate.maxLoan) : "₹0"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-800 pt-3">
                <div>
                  <p className="text-slate-400">Max EMI Room</p>
                  <p className="font-mono font-semibold text-white">{formatInr(estimate.maxEmiCapacity)}</p>
                </div>
                <div>
                  <p className="text-slate-400">Rate Band</p>
                  <p className="font-semibold text-amber-400">{meta.rateBand}</p>
                </div>
              </div>
              <p className="text-xs text-emerald-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                {estimate.lenders > 0
                  ? `Matches ~${estimate.lenders}+ partner lenders`
                  : "Adjust income or existing EMIs to view matches"}
              </p>
              <Link href="/apply" className="block">
                <Button className="w-full bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-semibold border-0 gap-1.5">
                  Unlock Verified Offers <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
