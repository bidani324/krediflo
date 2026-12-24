import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Building2, ExternalLink, ArrowRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SeoHead } from "@/components/SeoHead";
import { LENDING_PARTNERS, type ProductKey } from "@/data/site-data";

const FILTERS: { key: "all" | ProductKey; label: string }[] = [
  { key: "all", label: "All Products" },
  { key: "home", label: "Home Loan" },
  { key: "lap", label: "LAP" },
  { key: "business", label: "Business Loan" },
  { key: "personal", label: "Personal Loan" },
];

export default function LendingPartnersPage() {
  const [filter, setFilter] = useState<"all" | ProductKey>("all");
  const [category, setCategory] = useState<"all" | "Bank" | "NBFC" | "HFC">("all");

  const filtered = useMemo(
    () =>
      LENDING_PARTNERS.filter((p) => {
        if (filter !== "all" && !p.products.includes(filter)) return false;
        if (category !== "all" && p.category !== category) return false;
        return true;
      }),
    [filter, category],
  );

  return (
    <div className="min-h-screen bg-background pb-20">
      <SeoHead
        title="Lending Partners & Rate Matrix"
        description="Compare indicative interest rate bands, max loan amounts, tenures, processing fees, and turnaround times across Krediflo's bank, HFC, and NBFC partners."
        path="/lending-partners"
      />

      <section className="bg-[#030d1a] py-16 border-b border-cyan-900/30">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-4">
            <Building2 className="w-3.5 h-3.5" /> Regulated Lender Directory
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-4">
            Lending Partners &amp; Indicative Rates
          </h1>
          <p className="text-slate-300 text-base md:text-lg max-w-2xl">
            Representative terms across our core banks, HFCs, and NBFCs. Actual offers are issued solely by the
            lending partner in their Key Fact Statement (KFS).
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-6xl py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={filter === f.key ? "default" : "outline"}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {(["all", "Bank", "NBFC", "HFC"] as const).map((cat) => (
              <Button
                key={cat}
                size="sm"
                variant={category === cat ? "secondary" : "ghost"}
                onClick={() => setCategory(cat)}
              >
                {cat === "all" ? "All Types" : cat}
              </Button>
            ))}
          </div>
        </div>

        <Card className="border-border/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="py-3.5 px-4">Lender</th>
                  <th className="py-3.5 px-4">Products</th>
                  <th className="py-3.5 px-4">Indicative Rate</th>
                  <th className="py-3.5 px-4">Max Amount</th>
                  <th className="py-3.5 px-4">Max Tenure</th>
                  <th className="py-3.5 px-4">Processing Fee</th>
                  <th className="py-3.5 px-4">Typical TAT</th>
                  <th className="py-3.5 px-4 text-right">Official Site</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((p) => (
                  <tr key={p.name} className="hover:bg-accent/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-foreground">{p.name}</p>
                      <Badge variant="outline" className="mt-1 text-[10px]">{p.category}</Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {p.products.map((prod) => (
                          <span key={prod} className="text-[10px] uppercase font-medium px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                            {prod}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-foreground whitespace-nowrap">{p.rateRange}</td>
                    <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap">{p.maxAmount}</td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">{p.maxTenure}</td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">{p.processingFee}</td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">{p.tat}</td>
                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={p.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-cyan-500 hover:underline whitespace-nowrap"
                      >
                        Visit <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="border-cyan-500/20 bg-cyan-500/5">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-cyan-500 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Soft Pre-Check First
              </p>
              <p className="text-sm text-foreground font-medium">
                Unsure which lender fits your profile? Estimate your loan eligibility without impacting CIBIL.
              </p>
            </div>
            <Link href="/#eligibility">
              <Button className="shrink-0 gap-1.5 bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 font-semibold border-0">
                Quick Estimator <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
