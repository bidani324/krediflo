import { Link, useRoute } from "wouter";
import { BookOpen, ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SeoHead } from "@/components/SeoHead";
import { GUIDES } from "@/data/site-data";

export default function GuidesPage() {
  const [matchDetail, params] = useRoute("/guides/:slug");
  const article = matchDetail ? GUIDES.find((g) => g.slug === params?.slug) : null;

  if (matchDetail && article) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <SeoHead
          title={article.title}
          description={article.summary}
          path={`/guides/${article.slug}`}
          jsonLd={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.summary,
            publisher: { "@type": "Organization", name: "Krediflo" },
          }}
        />
        <section className="bg-[#030d1a] py-14 border-b border-cyan-900/30">
          <div className="container mx-auto px-4 max-w-3xl space-y-4">
            <Link href="/guides" className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" /> All Guides
            </Link>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-cyan-500/40 text-cyan-300">{article.category}</Badge>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {article.readTime} · Updated {article.updated}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">{article.title}</h1>
            <p className="text-slate-300 text-base">{article.summary}</p>
          </div>
        </section>

        <article className="container mx-auto px-4 max-w-3xl py-12 space-y-8">
          {article.sections.map((s) => (
            <section key={s.heading} className="space-y-3">
              <h2 className="text-xl font-bold text-foreground">{s.heading}</h2>
              {s.body.map((p) => (
                <p key={p.slice(0, 24)} className="text-muted-foreground leading-relaxed">{p}</p>
              ))}
            </section>
          ))}
          <Card className="border-cyan-500/20 bg-cyan-500/5 mt-8">
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-foreground">Run the numbers for your scenario</p>
                <p className="text-sm text-muted-foreground">Try our instant EMI, Balance Transfer, and eligibility tools — no login needed.</p>
              </div>
              <Link href="/#calculators">
                <Button className="gap-1.5 shrink-0">Open Calculators <ArrowRight className="w-4 h-4" /></Button>
              </Link>
            </CardContent>
          </Card>
        </article>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <SeoHead
        title="Guides & Lending Resources"
        description="Practical Indian loan guides covering Home Loan Balance Transfers, CIBIL soft vs hard enquiries, Account Aggregator, and LAP vs Business Loans."
        path="/guides"
      />
      <section className="bg-[#030d1a] py-16 border-b border-cyan-900/30">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-4">
            <BookOpen className="w-3.5 h-3.5" /> Krediflo Learning Hub
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-3">
            Borrow Smarter with Clear Guides
          </h1>
          <p className="text-slate-300 text-base md:text-lg max-w-2xl">
            Plain-English explainers on interest rates, credit scores, balance transfers, and RBI&apos;s Account Aggregator.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 max-w-5xl py-12 grid grid-cols-1 md:grid-cols-2 gap-6">
        {GUIDES.map((g) => (
          <Link key={g.slug} href={`/guides/${g.slug}`}>
            <Card className="h-full border-border/60 hover:border-cyan-500/40 hover:shadow-md transition-all cursor-pointer group">
              <CardContent className="p-6 flex flex-col h-full gap-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <Badge variant="outline">{g.category}</Badge>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {g.readTime}</span>
                </div>
                <h2 className="text-lg font-bold text-foreground group-hover:text-cyan-500 transition-colors">{g.title}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed flex-1">{g.summary}</p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-cyan-500 mt-auto pt-2">
                  Read guide <ArrowRight className="w-4 h-4" />
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
