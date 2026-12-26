import type { Config, Data } from "@puckeditor/core";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  QuickEligibilityEstimator,
  SmartBalanceTransferCalculator,
  SmartEmiCalculator,
} from "@/components/SmartCalculators";
import { CallbackForm as KredifloCallbackForm } from "@/components/CallbackForm";
import { FaqSection as KredifloFaqSection } from "@/components/FaqSection";
import { PartnerBand as KredifloPartnerBand } from "@/components/home/PartnerBand";
import { StepsStair as KredifloStepsStair } from "@/components/home/StepsStair";
import { EligibilityMeter as KredifloEligibilityMeter } from "@/pages/products/EligibilityMeter";
import { LBTCalculator } from "@/pages/products/BalanceTransfer";
import { DocChecklist as KredifloDocChecklist } from "@/pages/products/DocChecklist";
import { LTVEstimator } from "@/pages/products/PropertyEstimator";
import { PRODUCT_FAQS, type FaqItem, type ProductKey } from "@/data/site-data";
import { HOW_IT_WORKS } from "@/data/loan-content";
import "@/styles/home.css";

/* ─── Safe URL helper ─────────────────────────────────────────────────────── */

function sanitizeHref(raw: string | undefined, fallback = "#"): string {
  const val = (raw ?? "").trim();
  if (!val) return fallback;
  if (val.startsWith("/") && !val.startsWith("//")) return val;
  if (val.startsWith("#")) return val;
  try {
    const parsed = new URL(val);
    if (["https:", "http:", "mailto:", "tel:"].includes(parsed.protocol)) {
      return val;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function sanitizeImageUrl(raw: string | undefined): string | null {
  const val = (raw ?? "").trim();
  if (!val) return null;
  if (val.startsWith("/") && !val.startsWith("//")) return val;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return val;
    }
  } catch {
    return null;
  }
  return null;
}

function ActionButton({
  href,
  label,
  variant = "default",
  size = "lg",
  className = "",
  isEditing,
}: {
  href: string;
  label: string;
  variant?: "default" | "outline" | "secondary";
  size?: "default" | "lg";
  className?: string;
  isEditing?: boolean;
}) {
  const safe = sanitizeHref(href);
  if (isEditing) {
    return (
      <Button type="button" variant={variant} size={size} className={className}>
        {label}
      </Button>
    );
  }
  if (safe.startsWith("/") && !safe.startsWith("//")) {
    return (
      <Button asChild variant={variant} size={size} className={className}>
        <Link href={safe}>{label}</Link>
      </Button>
    );
  }
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <a href={safe}>{label}</a>
    </Button>
  );
}

/* ─── Icon lookup for FeatureGrid ─────────────────────────────────────────── */

const FEATURE_ICONS = {
  shield: ShieldCheck,
  zap: Zap,
  building: Building2,
  landmark: Landmark,
  trending: TrendingUp,
  clock: Clock,
  file: FileText,
  check: CheckCircle2,
  sparkles: Sparkles,
} as const;

type FeatureIconKey = keyof typeof FEATURE_ICONS;

/* ─── Puck Props Type Map ─────────────────────────────────────────────────── */

export type PuckProps = {
  HeroBanner: {
    badge?: string;
    title: string;
    subtitle: string;
    primaryCtaText?: string;
    primaryCtaLink?: string;
    secondaryCtaText?: string;
    secondaryCtaLink?: string;
    backgroundImageUrl?: string;
    tone: "dark" | "light";
  };
  RichTextSection: {
    heading?: string;
    body: string;
    align: "left" | "center" | "right";
    maxWidth: "narrow" | "medium" | "wide";
  };
  FeatureGrid: {
    eyebrow?: string;
    heading: string;
    subheading?: string;
    columns: "2" | "3" | "4";
    cards: {
      title: string;
      description: string;
      badge?: string;
      icon: FeatureIconKey;
    }[];
  };
  CtaBand: {
    headline: string;
    subtext: string;
    buttonLabel: string;
    buttonHref: string;
    variant: "primary" | "dark";
  };
  Spacer: {
    size: "sm" | "md" | "lg" | "xl";
  };
  SmartCalculators: {
    mode: "both" | "emi" | "balance-transfer" | "eligibility";
    heading?: string;
    subheading?: string;
    defaultPrincipal: number;
    defaultRate: number;
    defaultTenure: number;
  };
  CallbackForm: {
    heading?: string;
    subheading?: string;
    source: string;
  };
  FaqSection: {
    title: string;
    preset: ProductKey | "custom";
    customItems: FaqItem[];
    injectSchema: "true" | "false";
  };
  PartnerBand: Record<string, never>;
  StepsStair: {
    steps: { step: string; title: string; desc: string }[];
  };
  EligibilityMeter: {
    type: "business" | "personal";
  };
  BalanceTransfer: {
    defaultNewRate: string;
    anchor: string;
    focusLabel: string;
  };
  DocChecklist: {
    type: "home" | "lap" | "business" | "personal";
  };
  PropertyEstimator: Record<string, never>;
};

export const DEFAULT_PUCK_DATA: Data<PuckProps> = {
  root: { props: {} },
  content: [],
};

const SPACER_CLASSES: Record<PuckProps["Spacer"]["size"], string> = {
  sm: "h-6 md:h-8",
  md: "h-12 md:h-16",
  lg: "h-20 md:h-24",
  xl: "h-28 md:h-36",
};

const GRID_COL_CLASSES: Record<PuckProps["FeatureGrid"]["columns"], string> = {
  "2": "md:grid-cols-2",
  "3": "md:grid-cols-3",
  "4": "sm:grid-cols-2 lg:grid-cols-4",
};

const MAX_WIDTH_CLASSES: Record<
  PuckProps["RichTextSection"]["maxWidth"],
  string
> = {
  narrow: "max-w-2xl",
  medium: "max-w-4xl",
  wide: "max-w-6xl",
};

const ALIGN_CLASSES: Record<PuckProps["RichTextSection"]["align"], string> = {
  left: "text-left",
  center: "text-center mx-auto",
  right: "text-right ml-auto",
};

/* ─── Puck Config ─────────────────────────────────────────────────────────── */

export const puckConfig: Config<PuckProps> = {
  categories: {
    layout: {
      title: "Layout & Content",
      components: [
        "HeroBanner",
        "RichTextSection",
        "FeatureGrid",
        "CtaBand",
        "Spacer",
      ],
    },
    krediflo: {
      title: "Krediflo Components",
      components: [
        "SmartCalculators",
        "EligibilityMeter",
        "BalanceTransfer",
        "PropertyEstimator",
        "DocChecklist",
        "PartnerBand",
        "StepsStair",
        "FaqSection",
        "CallbackForm",
      ],
    },
  },
  components: {
    HeroBanner: {
      label: "Hero Banner",
      fields: {
        badge: { type: "text", label: "Eyebrow / Badge" },
        title: { type: "text", label: "Headline" },
        subtitle: { type: "textarea", label: "Subtitle" },
        primaryCtaText: { type: "text", label: "Primary Button Text" },
        primaryCtaLink: { type: "text", label: "Primary Button Link" },
        secondaryCtaText: { type: "text", label: "Secondary Button Text" },
        secondaryCtaLink: { type: "text", label: "Secondary Button Link" },
        backgroundImageUrl: {
          type: "text",
          label: "Background Image URL (optional)",
        },
        tone: {
          type: "radio",
          label: "Theme Tone",
          options: [
            { label: "Dark", value: "dark" },
            { label: "Light", value: "light" },
          ],
        },
      },
      defaultProps: {
        badge: "Fast Digital Sanction",
        title: "Compare & Apply for Loans Online",
        subtitle:
          "Check indicative rates from 40+ banks & NBFCs using consent-based verification — zero impact on your CIBIL score.",
        primaryCtaText: "Check Eligibility",
        primaryCtaLink: "/apply",
        secondaryCtaText: "View Rate Matrix",
        secondaryCtaLink: "/lending-partners",
        backgroundImageUrl: "",
        tone: "dark",
      },
      render: ({
        badge,
        title,
        subtitle,
        primaryCtaText,
        primaryCtaLink,
        secondaryCtaText,
        secondaryCtaLink,
        backgroundImageUrl,
        tone,
        puck,
      }) => {
        const bgUrl = sanitizeImageUrl(backgroundImageUrl);
        const isDark = tone === "dark";
        return (
          <section
            className={`relative overflow-hidden py-16 md:py-24 border-b ${
              isDark
                ? "bg-slate-950 text-white border-slate-800"
                : "bg-muted/40 text-foreground border-border"
            }`}
          >
            {bgUrl && (
              <div
                className={`absolute inset-0 bg-cover bg-center ${isDark ? "opacity-25" : "opacity-15"}`}
                style={{ backgroundImage: `url("${bgUrl.replace(/"/g, "%22")}")` }}
              />
            )}
            <div className="container mx-auto px-4 max-w-5xl relative z-10 text-center space-y-5">
              {badge && (
                <Badge
                  variant={isDark ? "outline" : "secondary"}
                  className={
                    isDark
                      ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-300"
                      : ""
                  }
                >
                  {badge}
                </Badge>
              )}
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08]">
                {title}
              </h1>
              {subtitle && (
                <p
                  className={`text-base sm:text-lg max-w-2xl mx-auto leading-relaxed ${
                    isDark ? "text-slate-300" : "text-muted-foreground"
                  }`}
                >
                  {subtitle}
                </p>
              )}
              {(primaryCtaText || secondaryCtaText) && (
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {primaryCtaText && (
                    <ActionButton
                      href={primaryCtaLink || "/apply"}
                      label={primaryCtaText}
                      isEditing={puck.isEditing}
                      className={
                        isDark
                          ? "bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold border-0"
                          : ""
                      }
                    />
                  )}
                  {secondaryCtaText && (
                    <ActionButton
                      href={secondaryCtaLink || "/#calculators"}
                      label={secondaryCtaText}
                      variant="outline"
                      isEditing={puck.isEditing}
                      className={
                        isDark
                          ? "border-slate-600 bg-slate-900/50 text-white hover:bg-slate-800"
                          : ""
                      }
                    />
                  )}
                </div>
              )}
            </div>
          </section>
        );
      },
    },

    RichTextSection: {
      label: "Rich Text Section",
      fields: {
        heading: { type: "text", label: "Heading" },
        body: { type: "textarea", label: "Body (blank line = new paragraph)" },
        align: {
          type: "radio",
          label: "Alignment",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        maxWidth: {
          type: "select",
          label: "Container Width",
          options: [
            { label: "Narrow", value: "narrow" },
            { label: "Medium", value: "medium" },
            { label: "Wide", value: "wide" },
          ],
        },
      },
      defaultProps: {
        heading: "Why borrowers choose Krediflo",
        body: "We combine digital verification via CIBIL, MCA21, and RBI's Account Aggregator framework so you can compare transparent loan terms across regulated lenders without repetitive paperwork.\n\nEvery data pull happens only with your explicit consent recorded in our DPDP audit ledger.",
        align: "left",
        maxWidth: "medium",
      },
      render: ({ heading, body, align, maxWidth }) => {
        const paragraphs = (body || "")
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        return (
          <section className="py-14 bg-background">
            <div className="container mx-auto px-4">
              <div
                className={`${MAX_WIDTH_CLASSES[maxWidth]} ${ALIGN_CLASSES[align]} space-y-4 mx-auto`}
              >
                {heading && (
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    {heading}
                  </h2>
                )}
                <div className="space-y-3 text-base text-muted-foreground leading-relaxed">
                  {paragraphs.map((para, i) => (
                    <p key={i} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );
      },
    },

    FeatureGrid: {
      label: "Feature Grid",
      fields: {
        eyebrow: { type: "text", label: "Eyebrow" },
        heading: { type: "text", label: "Heading" },
        subheading: { type: "textarea", label: "Subheading" },
        columns: {
          type: "select",
          label: "Columns",
          options: [
            { label: "2 Columns", value: "2" },
            { label: "3 Columns", value: "3" },
            { label: "4 Columns", value: "4" },
          ],
        },
        cards: {
          type: "array",
          label: "Cards",
          arrayFields: {
            title: { type: "text", label: "Title" },
            description: { type: "textarea", label: "Description" },
            badge: { type: "text", label: "Badge (optional)" },
            icon: {
              type: "select",
              label: "Icon",
              options: [
                { label: "Shield", value: "shield" },
                { label: "Zap", value: "zap" },
                { label: "Building", value: "building" },
                { label: "Landmark", value: "landmark" },
                { label: "Trending Up", value: "trending" },
                { label: "Clock", value: "clock" },
                { label: "Document", value: "file" },
                { label: "Checkmark", value: "check" },
                { label: "Sparkles", value: "sparkles" },
              ],
            },
          },
          getItemSummary: (item) => item.title || "Feature Card",
          defaultItemProps: {
            title: "Feature Title",
            description: "Explain the benefit clearly for the borrower.",
            badge: "",
            icon: "check",
          },
        },
      },
      defaultProps: {
        eyebrow: "Key Benefits",
        heading: "Everything you need for a faster approval",
        subheading: "Built on consent-based APIs and regulated lender transparency.",
        columns: "3",
        cards: [
          {
            title: "Zero Score Impact",
            description:
              "Estimate eligibility locally before you consent to a bureau enquiry.",
            badge: "Soft Check",
            icon: "shield",
          },
          {
            title: "Paperless Banking",
            description:
              "Share 6-month statements directly via RBI's Account Aggregator.",
            badge: "AA Ready",
            icon: "zap",
          },
          {
            title: "40+ Lending Partners",
            description:
              "Compare indicative rates, processing fees, and turnaround times side by side.",
            badge: "Regulated",
            icon: "landmark",
          },
        ],
      },
      render: ({ eyebrow, heading, subheading, columns, cards }) => (
        <section className="py-16 bg-muted/30 border-y border-border/50">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              {eyebrow && (
                <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                  {eyebrow}
                </p>
              )}
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {heading}
              </h2>
              {subheading && (
                <p className="text-sm sm:text-base text-muted-foreground">
                  {subheading}
                </p>
              )}
            </div>
            <div className={`grid grid-cols-1 gap-5 ${GRID_COL_CLASSES[columns]}`}>
              {(cards ?? []).map((card, idx) => {
                const Icon = FEATURE_ICONS[card.icon] ?? CheckCircle2;
                return (
                  <Card key={`${card.title}-${idx}`} className="h-full border-border">
                    <CardContent className="p-6 flex flex-col gap-3 h-full">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        {card.badge && (
                          <Badge variant="secondary" className="text-[10px]">
                            {card.badge}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-bold text-base text-foreground">
                        {card.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {card.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      ),
    },

    CtaBand: {
      label: "CTA Band",
      fields: {
        headline: { type: "text", label: "Headline" },
        subtext: { type: "textarea", label: "Subtext" },
        buttonLabel: { type: "text", label: "Button Label" },
        buttonHref: { type: "text", label: "Button Link" },
        variant: {
          type: "radio",
          label: "Style",
          options: [
            { label: "Dark Slate", value: "dark" },
            { label: "Primary Tint", value: "primary" },
          ],
        },
      },
      defaultProps: {
        headline: "Ready to check your loan eligibility?",
        subtext: "Compare indicative rates from regulated lenders in under 2 minutes.",
        buttonLabel: "Start Application",
        buttonHref: "/apply",
        variant: "dark",
      },
      render: ({ headline, subtext, buttonLabel, buttonHref, variant, puck }) => {
        const isDark = variant === "dark";
        const safeHref = sanitizeHref(buttonHref, "/apply");
        const content = (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2
                className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                  isDark ? "text-white" : "text-foreground"
                }`}
              >
                {headline}
              </h2>
              {subtext && (
                <p
                  className={`text-sm sm:text-base ${
                    isDark ? "text-slate-300" : "text-muted-foreground"
                  }`}
                >
                  {subtext}
                </p>
              )}
            </div>
            {buttonLabel &&
              (puck.isEditing ? (
                <Button
                  type="button"
                  size="lg"
                  className={`shrink-0 gap-2 ${
                    isDark
                      ? "bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold border-0"
                      : ""
                  }`}
                >
                  {buttonLabel} <ArrowRight className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  asChild
                  size="lg"
                  className={`shrink-0 gap-2 ${
                    isDark
                      ? "bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold border-0"
                      : ""
                  }`}
                >
                  {safeHref.startsWith("/") && !safeHref.startsWith("//") ? (
                    <Link href={safeHref}>
                      {buttonLabel} <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <a href={safeHref}>
                      {buttonLabel} <ArrowRight className="w-4 h-4" />
                    </a>
                  )}
                </Button>
              ))}
          </div>
        );
        return (
          <section className="py-12 bg-background">
            <div className="container mx-auto px-4 max-w-6xl">
              <div
                className={`rounded-2xl p-8 md:p-10 border ${
                  isDark
                    ? "bg-slate-950 border-slate-800"
                    : "bg-primary/5 border-primary/20"
                }`}
              >
                {content}
              </div>
            </div>
          </section>
        );
      },
    },

    Spacer: {
      label: "Spacer",
      fields: {
        size: {
          type: "select",
          label: "Vertical Spacing",
          options: [
            { label: "Small", value: "sm" },
            { label: "Medium", value: "md" },
            { label: "Large", value: "lg" },
            { label: "Extra Large", value: "xl" },
          ],
        },
      },
      defaultProps: { size: "md" },
      render: ({ size, puck }) => (
        <div
          className={`${SPACER_CLASSES[size]} ${
            puck.isEditing
              ? "border border-dashed border-muted-foreground/25 rounded-md flex items-center justify-center text-[11px] text-muted-foreground"
              : ""
          }`}
          aria-hidden={!puck.isEditing}
        >
          {puck.isEditing ? `Spacer (${size})` : null}
        </div>
      ),
    },

    SmartCalculators: {
      label: "Smart Calculators",
      fields: {
        mode: {
          type: "select",
          label: "Calculator View",
          options: [
            { label: "EMI + Balance Transfer (Side by Side)", value: "both" },
            { label: "EMI Calculator Only", value: "emi" },
            { label: "Balance Transfer ROI Only", value: "balance-transfer" },
            { label: "Pre-Login Eligibility Estimator", value: "eligibility" },
          ],
        },
        heading: { type: "text", label: "Heading (optional)" },
        subheading: { type: "text", label: "Subheading (optional)" },
        defaultPrincipal: { type: "number", label: "Default Principal (₹)" },
        defaultRate: { type: "number", label: "Default Interest Rate (%)" },
        defaultTenure: { type: "number", label: "Default Tenure (Months)" },
      },
      defaultProps: {
        mode: "both",
        heading: "Interactive Loan Calculators",
        subheading:
          "Adjust sliders for instant EMI, principal-vs-interest breakdown, CSV schedules, and true Balance Transfer savings.",
        defaultPrincipal: 5000000,
        defaultRate: 8.5,
        defaultTenure: 240,
      },
      render: ({
        mode,
        heading,
        subheading,
        defaultPrincipal,
        defaultRate,
        defaultTenure,
      }) => {
        if (mode === "eligibility") {
          return <QuickEligibilityEstimator />;
        }
        return (
          <section className="py-16 bg-background">
            <div className="container mx-auto px-4 max-w-6xl space-y-8">
              {(heading || subheading) && (
                <div className="text-center max-w-2xl mx-auto space-y-2">
                  {heading && (
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                      {heading}
                    </h2>
                  )}
                  {subheading && (
                    <p className="text-sm sm:text-base text-muted-foreground">
                      {subheading}
                    </p>
                  )}
                </div>
              )}
              {mode === "emi" ? (
                <div className="max-w-2xl mx-auto">
                  <SmartEmiCalculator
                    defaultPrincipal={defaultPrincipal}
                    defaultRate={defaultRate}
                    defaultTenure={defaultTenure}
                  />
                </div>
              ) : mode === "balance-transfer" ? (
                <div className="max-w-2xl mx-auto">
                  <SmartBalanceTransferCalculator
                    defaultPrincipal={defaultPrincipal}
                    defaultNewRate={defaultRate}
                    defaultTenure={defaultTenure}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
                  <SmartEmiCalculator
                    defaultPrincipal={defaultPrincipal}
                    defaultRate={defaultRate}
                    defaultTenure={defaultTenure}
                  />
                  <SmartBalanceTransferCalculator
                    defaultPrincipal={defaultPrincipal}
                    defaultNewRate={defaultRate}
                    defaultTenure={defaultTenure}
                  />
                </div>
              )}
            </div>
          </section>
        );
      },
    },

    CallbackForm: {
      label: "Callback Form",
      fields: {
        heading: { type: "text", label: "Heading (optional)" },
        subheading: { type: "text", label: "Subheading (optional)" },
        source: { type: "text", label: "Lead Source Tag" },
      },
      defaultProps: {
        heading: "Speak with a Loan Advisor",
        subheading: "Request a free callback with zero credit score impact.",
        source: "cms_page",
      },
      render: ({ heading, subheading, source }) => (
        <section className="py-16 bg-muted/30 border-y border-border/50">
          <div className="container mx-auto px-4 max-w-3xl space-y-6">
            {(heading || subheading) && (
              <div className="text-center space-y-2">
                {heading && (
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {heading}
                  </h2>
                )}
                {subheading && (
                  <p className="text-sm sm:text-base text-muted-foreground">
                    {subheading}
                  </p>
                )}
              </div>
            )}
            <KredifloCallbackForm source={source || "cms_page"} />
          </div>
        </section>
      ),
    },

    FaqSection: {
      label: "FAQ Section",
      fields: {
        title: { type: "text", label: "Section Title" },
        preset: {
          type: "select",
          label: "FAQ Source",
          options: [
            { label: "Home Loan FAQs", value: "home" },
            { label: "Loan Against Property FAQs", value: "lap" },
            { label: "Business Loan FAQs", value: "business" },
            { label: "Personal Loan FAQs", value: "personal" },
            { label: "Custom FAQs Below", value: "custom" },
          ],
        },
        customItems: {
          type: "array",
          label: "Custom FAQ Items (when Preset = Custom)",
          arrayFields: {
            q: { type: "text", label: "Question" },
            a: { type: "textarea", label: "Answer" },
          },
          getItemSummary: (item) => item.q || "Question",
          defaultItemProps: {
            q: "How do I apply?",
            a: "Click Apply Now, complete consent-based verification, and compare lender offers.",
          },
        },
        injectSchema: {
          type: "radio",
          label: "Inject FAQPage JSON-LD SEO Schema",
          options: [
            { label: "Yes", value: "true" },
            { label: "No", value: "false" },
          ],
        },
      },
      defaultProps: {
        title: "Frequently Asked Questions",
        preset: "home",
        customItems: [
          {
            q: "Does checking eligibility affect my CIBIL score?",
            a: "No. Indicative estimators run locally and never trigger a hard bureau pull.",
          },
        ],
        injectSchema: "true",
      },
      render: ({ title, preset, customItems, injectSchema, puck }) => {
        const items =
          preset === "custom" ? customItems : PRODUCT_FAQS[preset];
        return (
          <KredifloFaqSection
            items={items}
            title={title}
            injectSchema={injectSchema === "true" && !puck.isEditing}
          />
        );
      },
    },

    PartnerBand: {
      label: "Partner Bank Marquee",
      fields: {},
      defaultProps: {},
      render: () => (
        <div className="kh">
          <KredifloPartnerBand />
        </div>
      ),
    },

    StepsStair: {
      label: "How It Works (Steps)",
      fields: {
        steps: {
          type: "array",
          label: "Steps",
          arrayFields: {
            step: { type: "text", label: "Step Number" },
            title: { type: "text", label: "Title" },
            desc: { type: "textarea", label: "Description" },
          },
          getItemSummary: (item) => `${item.step}. ${item.title || "Step"}`,
          defaultItemProps: {
            step: "01",
            title: "Step Title",
            desc: "Describe this step briefly.",
          },
        },
      },
      defaultProps: {
        steps: HOW_IT_WORKS.map((s) => ({
          step: s.step,
          title: s.title,
          desc: s.desc,
        })),
      },
      render: ({ steps }) => (
        <div className="kh">
          <KredifloStepsStair
            steps={steps?.length ? steps : HOW_IT_WORKS}
            idPrefix="puck-step"
          />
        </div>
      ),
    },

    EligibilityMeter: {
      label: "Eligibility Meter",
      fields: {
        type: {
          type: "radio",
          label: "Loan Type",
          options: [
            { label: "Personal Loan", value: "personal" },
            { label: "Business Loan", value: "business" },
          ],
        },
      },
      defaultProps: { type: "personal" },
      render: ({ type }) => <KredifloEligibilityMeter type={type} />,
    },

    BalanceTransfer: {
      label: "Balance Transfer Calculator",
      fields: {
        defaultNewRate: { type: "text", label: "Default New Rate (%)" },
        anchor: { type: "text", label: "HTML Anchor ID" },
        focusLabel: { type: "text", label: "Focus Label" },
      },
      defaultProps: {
        defaultNewRate: "8.4",
        anchor: "balance-transfer",
        focusLabel: "Tenure Reduction",
      },
      render: ({ defaultNewRate, anchor, focusLabel }) => (
        <LBTCalculator
          defaultNewRate={defaultNewRate}
          anchor={anchor}
          focusLabel={focusLabel}
        />
      ),
    },

    DocChecklist: {
      label: "Document Checklist",
      fields: {
        type: {
          type: "select",
          label: "Loan Type",
          options: [
            { label: "Home Loan", value: "home" },
            { label: "Loan Against Property", value: "lap" },
            { label: "Business Loan", value: "business" },
            { label: "Personal Loan", value: "personal" },
          ],
        },
      },
      defaultProps: { type: "home" },
      render: ({ type }) => <KredifloDocChecklist type={type} />,
    },

    PropertyEstimator: {
      label: "Property LTV Estimator",
      fields: {},
      defaultProps: {},
      render: () => <LTVEstimator />,
    },
  },
};
