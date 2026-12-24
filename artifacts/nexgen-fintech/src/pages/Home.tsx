import { motion } from "framer-motion";
import { Link } from "wouter";
import {
  ArrowRight, Zap, ShieldCheck, Building2, Database,
  CheckCircle2, ChevronRight, Home as HomeIcon, Landmark,
  Briefcase, User, TrendingUp, BookOpen,
} from "lucide-react";
import { MobileHome } from "@/components/MobileHome";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SeoHead } from "@/components/SeoHead";
import { FaqSection } from "@/components/FaqSection";
import { CallbackForm } from "@/components/CallbackForm";
import {
  QuickEligibilityEstimator,
  SmartBalanceTransferCalculator,
  SmartEmiCalculator,
} from "@/components/SmartCalculators";
import { LENDING_PARTNERS, PRODUCT_FAQS, GUIDES } from "@/data/site-data";

const LOAN_PRODUCTS = [
  {
    icon: HomeIcon,
    label: "Home Loan",
    rate: "8.40% p.a.",
    highlight: "New purchase & balance transfer",
    description: "Finance your dream home or reduce your existing EMI with our Balance Transfer ROI calculator.",
    href: "/home-loan",
    color: "text-cyan-500",
    bg: "bg-cyan-50 dark:bg-cyan-900/20",
  },
  {
    icon: Landmark,
    label: "Loan Against Property",
    rate: "9.00% p.a.",
    highlight: "High value, lower interest",
    description: "Unlock equity from residential or commercial property for business expansion or long-term goals.",
    href: "/lap",
    color: "text-cyan-500",
    bg: "bg-cyan-50 dark:bg-cyan-900/20",
  },
  {
    icon: Briefcase,
    label: "Business Loan",
    rate: "11.00% p.a.",
    highlight: "MCA-verified processing",
    description: "Faster working capital with consent-based MCA21 company standing and GST/banking review.",
    href: "/business-loan",
    color: "text-blue-500",
    bg: "bg-blue-50 dark:bg-blue-900/20",
  },
  {
    icon: User,
    label: "Personal Loan",
    rate: "10.50% p.a.",
    highlight: "Instant eligibility estimate",
    description: "Digital verification via CIBIL & Account Aggregator with zero branch visits for salaried and self-employed.",
    href: "/personal-loan",
    color: "text-cyan-500",
    bg: "bg-cyan-50 dark:bg-cyan-900/20",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Estimate First (Zero Score Impact)",
    desc: "Use our calculators and eligibility estimator freely — no login, PAN, or bureau pull required.",
  },
  {
    step: "02",
    title: "Create Account & Consent",
    desc: "Sign up with your mobile number (PAN optional until you apply). Every consent is logged under DPDP.",
  },
  {
    step: "03",
    title: "Digital Verification",
    desc: "Approve CIBIL, MCA (for businesses), and RBI Account Aggregator bank statement sharing in minutes.",
  },
  {
    step: "04",
    title: "Compare & Track Live",
    desc: "Review matched bank/NBFC options and track your application live through sanction and disbursal.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col w-full pb-12">
      <SeoHead
        title="Krediflo | Seamless Credit & Data Flow"
        description="API-first Indian loan aggregator. Estimate eligibility without hurting CIBIL, compare 15+ core bank & NBFC partners, and apply for Home, LAP, Business, or Personal loans."
        path="/"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FinancialService",
          name: "Krediflo",
          url: "https://krediflo.com",
          areaServed: "IN",
          description: "Consent-based loan facilitation platform connecting borrowers with regulated Indian banks, HFCs, and NBFCs.",
        }}
      />

      <MobileHome products={LOAN_PRODUCTS} steps={HOW_IT_WORKS} />

      {/* ── Hero (Local CSS mesh — zero external image dependency) ─────────── */}
      <section className="hidden md:block relative w-full bg-[#030d1a] py-24 lg:py-32 overflow-hidden">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 25%, rgba(0,210,255,0.22), transparent 40%), radial-gradient(circle at 80% 70%, rgba(37,99,235,0.22), transparent 45%), linear-gradient(rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.06) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 100% 100%, 48px 48px, 48px 48px",
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-[#030d1a] to-transparent" />

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <Zap className="w-3 h-3" /> Official DSA Partner — 40+ Banks &amp; NBFCs
            </div>

            <motion.h1
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.05] tracking-tight mb-6"
            >
              Seamless Data.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                Effortless Credit.
              </span>
            </motion.h1>

            <p className="text-lg md:text-xl text-slate-300 mb-10 max-w-2xl">
              Compare Home, LAP, Business, and Personal loans from regulated lenders. Consent-based CIBIL,
              Account Aggregator, and MCA verification — start with a zero-impact eligibility check.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <a href="#eligibility">
                <Button size="lg" className="w-full sm:w-auto text-base h-12 px-8 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-semibold border-0 shadow-lg shadow-cyan-500/25">
                  Check Eligibility (No Score Impact) <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </a>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-base h-12 px-8 border-slate-600 text-slate-200 hover:bg-slate-800 hover:text-white">
                  Track My Application
                </Button>
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap gap-6">
              {[
                { icon: ShieldCheck, label: "TLS Encrypted Data" },
                { icon: CheckCircle2, label: "DPDP Consent Ledger" },
                { icon: TrendingUp, label: "Live Loan Tracking" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 text-sm text-slate-300">
                  <Icon className="w-4 h-4 text-cyan-400" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Partner Trust Bar (SMFG India Credit updated) ─────────────────── */}
      <section className="py-8 bg-[#040f1f] border-y border-cyan-900/30 overflow-hidden">
        <div className="container mx-auto px-4 mb-4 flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
          <p className="text-xs font-medium tracking-widest text-slate-300 uppercase">
            Leading banks, HFCs &amp; NBFCs
          </p>
          <Link href="/lending-partners" className="text-xs text-cyan-400 hover:underline">
            View full rate matrix →
          </Link>
        </div>
        <div className="relative flex overflow-hidden">
          <div className="flex animate-marquee whitespace-nowrap">
            {[...LENDING_PARTNERS, ...LENDING_PARTNERS].map((bank, i) => (
              <span
                key={`${bank.name}-${i}`}
                className="inline-flex items-center mx-4 text-slate-300 font-semibold text-sm tracking-wide border border-slate-800 rounded-full px-5 py-2 bg-slate-900/60 flex-shrink-0"
              >
                {bank.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pre-login Eligibility Quick Estimator ─────────────────────────── */}
      <QuickEligibilityEstimator />

      {/* ── Krediflo Engine (always visible — no stuck scroll reveal) ──────── */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">The Krediflo Engine</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Three consent-driven data flows that eliminate repetitive PDFs and speed up lender review.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Database,
                color: "text-cyan-500",
                bg: "bg-cyan-500/10 border-cyan-500/20",
                title: "Consent-Based CIBIL",
                tag: "Credit Report API",
                desc: "Pre-estimate locally with zero score impact. Only when you apply and consent do we fetch your bureau report.",
              },
              {
                icon: Zap,
                color: "text-blue-500",
                bg: "bg-blue-500/10 border-blue-500/20",
                title: "Account Aggregator",
                tag: "Paperless Income Proof",
                desc: "Encrypted consent shares your 6-month bank statements directly via the RBI-approved AA framework.",
              },
              {
                icon: Building2,
                color: "text-emerald-500",
                bg: "bg-emerald-500/10 border-emerald-500/20",
                title: "Business Health (MCA)",
                tag: "MCA21 Integration",
                desc: "Used only for Business & entity LAP loans to verify director details and company standing automatically.",
              },
            ].map(({ icon: Icon, color, bg, title, tag, desc }) => (
              <Card key={title} className="h-full border-border/60 hover:border-cyan-500/30 transition-colors duration-200 hover:shadow-md">
                <CardContent className="pt-7 pb-7 flex flex-col gap-4">
                  <div className={`w-12 h-12 rounded-xl border ${bg} flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${color}`} />
                  </div>
                  <div>
                    <p className={`text-[10px] font-semibold tracking-widest uppercase mb-1.5 ${color}`}>{tag}</p>
                    <h3 className="text-xl font-bold mb-2">{title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── Loan Products (consistent borders, aligned baselines, accurate CTA) ─ */}
      <section className="hidden md:block py-20 bg-slate-50 dark:bg-slate-900/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Loan Products</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Compare indicative rates, fees, and eligibility — all from one platform.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {LOAN_PRODUCTS.map((p) => (
              <Card key={p.label} className="h-full border-border/60 hover:border-cyan-500/40 hover:shadow-md transition-all duration-200 group flex flex-col">
                <CardContent className="pt-7 pb-7 flex flex-col h-full gap-4">
                  <div className={`w-11 h-11 rounded-xl ${p.bg} flex items-center justify-center shrink-0`}>
                    <p.icon className={`w-5 h-5 ${p.color}`} />
                  </div>
                  <div className="flex-1 flex flex-col">
                    <p className={`text-[10px] font-semibold tracking-widest uppercase mb-1 ${p.color}`}>{p.highlight}</p>
                    <h3 className="text-base font-bold mb-1.5">{p.label}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-4 flex-1">{p.description}</p>
                    <p className="text-sm font-semibold text-amber-500 mb-4">Starting {p.rate}</p>
                    <Link href={p.href} className="mt-auto">
                      <Button variant="outline" size="sm" className="w-full gap-1 border-border group-hover:border-cyan-500/60 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                        Explore &amp; Check Rates <ChevronRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works (always visible — no stuck opacity) ───────────────── */}
      <section className="hidden md:block py-20 bg-[#030d1a]">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">How Krediflo Works</h2>
            <p className="text-slate-300 max-w-xl mx-auto">Four transparent steps from rate check to sanction tracking.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 flex flex-col gap-3">
                <div className="w-10 h-10 rounded-full bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                  <span className="text-cyan-400 font-bold text-sm">{item.step}</span>
                </div>
                <h3 className="font-bold text-white">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link href="/apply">
              <Button size="lg" className="bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-semibold shadow-lg shadow-cyan-500/25 gap-2 border-0">
                Start My Loan Application <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Smart Calculators ─────────────────────────────────────────────── */}
      <section id="calculators" className="py-20 bg-background scroll-mt-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Interactive Loan Calculators</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Adjust sliders for instant EMI, principal-vs-interest breakdown, CSV schedules, and true Balance Transfer savings.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            <SmartEmiCalculator />
            <SmartBalanceTransferCalculator />
          </div>
        </div>
      </section>

      {/* ── Guides Preview ────────────────────────────────────────────────── */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900/20 border-t border-border/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[10px] font-semibold tracking-widest uppercase text-cyan-500 mb-2 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Guides &amp; Insights
              </p>
              <h2 className="text-2xl md:text-3xl font-bold">Make Confident Credit Decisions</h2>
            </div>
            <Link href="/guides" className="text-sm font-medium text-cyan-500 hover:underline">
              Browse all guides →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {GUIDES.map((g) => (
              <Link key={g.slug} href={`/guides/${g.slug}`}>
                <Card className="h-full border-border/60 hover:border-cyan-500/40 transition-colors cursor-pointer">
                  <CardContent className="p-5 flex flex-col h-full gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-500">{g.category}</span>
                    <h3 className="font-bold text-sm leading-snug text-foreground">{g.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed flex-1">{g.summary}</p>
                    <span className="text-xs font-medium text-cyan-500 mt-auto pt-2">{g.readTime} →</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQs ──────────────────────────────────────────────────────────── */}
      <FaqSection items={PRODUCT_FAQS.home} title="Frequently Asked Questions" />

      {/* ── Callback Section ──────────────────────────────────────────────── */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900/20 border-t border-border/50">
        <div className="container mx-auto px-4 max-w-3xl">
          <CallbackForm source="homepage" />
        </div>
      </section>
    </div>
  );
}
