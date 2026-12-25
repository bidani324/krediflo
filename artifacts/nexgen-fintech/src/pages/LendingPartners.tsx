import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Building2, ExternalLink, ArrowRight, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

      <section className="bg-slate-950 py-16 border-b border-slate-800">
        <div className="container mx-auto px-4 max-w-6xl space-y-4">
          <Badge variant="outline" className="border-slate-700 bg-slate-900 text-cyan-300 gap-1.5">
            <Building2 className="w-3.5 h-3.5" /> Regulated Lender Directory
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
            Lending Partners &amp; Indicative Rates
          </h1>
          <p className="text-slate-300 text-base md:text-lg max-w-2xl">
            Representative terms across our core banks, HFCs, and NBFCs. Actual offers are issued solely by the
            lending partner in their Key Fact Statement (KFS).
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-6xl py-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as "all" | ProductKey)}>
            <TabsList className="flex-wrap h-auto">
              {FILTERS.map((f) => (
                <TabsTrigger key={f.key} value={f.key}>
                  {f.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Tabs value={category} onValueChange={(v) => setCategory(v as "all" | "Bank" | "NBFC" | "HFC")}>
            <TabsList>
              {(["all", "Bank", "NBFC", "HFC"] as const).map((cat) => (
                <TabsTrigger key={cat} value={cat}>
                  {cat === "all" ? "All Types" : cat}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <Card className="border-border overflow-hidden shadow-sm">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="px-4 py-3">Lender</TableHead>
                <TableHead className="px-4 py-3">Products</TableHead>
                <TableHead className="px-4 py-3">Indicative Rate</TableHead>
                <TableHead className="px-4 py-3">Max Amount</TableHead>
                <TableHead className="px-4 py-3">Max Tenure</TableHead>
                <TableHead className="px-4 py-3">Processing Fee</TableHead>
                <TableHead className="px-4 py-3">Typical TAT</TableHead>
                <TableHead className="px-4 py-3 text-right">Official Site</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.name}>
                  <TableCell className="px-4 py-3.5">
                    <p className="font-semibold text-foreground">{p.name}</p>
                    <Badge variant="outline" className="mt-1 text-[10px]">{p.category}</Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {p.products.map((prod) => (
                        <Badge key={prod} variant="secondary" className="text-[10px] uppercase font-medium px-1.5 py-0">
                          {prod}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3.5 font-mono text-xs font-semibold text-foreground whitespace-nowrap">
                    {p.rateRange}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 font-mono text-xs whitespace-nowrap">{p.maxAmount}</TableCell>
                  <TableCell className="px-4 py-3.5 text-xs whitespace-nowrap">{p.maxTenure}</TableCell>
                  <TableCell className="px-4 py-3.5 text-xs whitespace-nowrap">{p.processingFee}</TableCell>
                  <TableCell className="px-4 py-3.5 text-xs whitespace-nowrap">{p.tat}</TableCell>
                  <TableCell className="px-4 py-3.5 text-right">
                    <a
                      href={p.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap"
                    >
                      Visit <ExternalLink className="w-3 h-3" />
                    </a>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="border-primary/20 bg-primary/5 shadow-none">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Soft Pre-Check First
              </p>
              <p className="text-sm text-foreground font-medium">
                Unsure which lender fits your profile? Estimate your loan eligibility without impacting CIBIL.
              </p>
            </div>
            <Link href="/#eligibility">
              <Button className="shrink-0 gap-1.5">
                Quick Estimator <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
