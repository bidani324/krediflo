import { Link } from "wouter";
import { ShieldCheck, FileText, Scale, Building2, Mail, MapPin, Clock, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SeoHead } from "@/components/SeoHead";
import { CallbackForm } from "@/components/CallbackForm";
import { SITE_INFO } from "@/data/site-data";

function LegalShell({
  badge,
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  badge: string;
  title: string;
  subtitle: string;
  icon: typeof ShieldCheck;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <section className="bg-[#030d1a] py-16 border-b border-cyan-900/30">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-4">
            <Icon className="w-3.5 h-3.5" /> {badge}
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight mb-3">{title}</h1>
          <p className="text-slate-300 text-base md:text-lg max-w-2xl">{subtitle}</p>
        </div>
      </section>
      <div className="container mx-auto px-4 max-w-4xl py-12 space-y-8 text-sm md:text-base text-muted-foreground leading-relaxed">
        {children}
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <>
      <SeoHead
        title="Privacy Policy (DPDP Act 2023)"
        description="How Krediflo collects, encrypts, processes, and protects personal, PAN, credit bureau, and Account Aggregator data."
        path="/privacy-policy"
      />
      <LegalShell
        badge={`Policy Version ${SITE_INFO.policyVersion} · Updated ${SITE_INFO.policyUpdated}`}
        title="Privacy Policy"
        subtitle="Clear, consent-first data practices aligned with India's Digital Personal Data Protection (DPDP) Act, 2023."
        icon={ShieldCheck}
      >
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">1. Who We Are</h2>
          <p>
            {SITE_INFO.legalEntity} (&ldquo;Krediflo&rdquo;) operates <strong className="text-foreground">krediflo.com</strong>{" "}
            as a loan facilitation platform and Direct Selling Agent (DSA) from {SITE_INFO.registeredOffice}. We are not a
            bank or NBFC and do not lend directly.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">2. Data We Collect &amp; When</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong className="text-foreground">Account creation:</strong> Name, mobile number, optional address, and hashed password. PAN is <strong className="text-foreground">optional at sign-up</strong> and requested only when you apply for a loan.</li>
            <li><strong className="text-foreground">Loan application (with explicit consent):</strong> PAN, date of birth, income/employment details, co-applicant details, and uploaded property/financial documents.</li>
            <li><strong className="text-foreground">Third-party API fetches (consent-based):</strong> Credit bureau reports (CIBIL), MCA21 company/director records (for business/entity applicants), and bank statements fetched via an RBI-licensed Account Aggregator.</li>
            <li><strong className="text-foreground">Audit logs:</strong> Immutable timestamps, policy version, IP address, and browser metadata recording each consent you grant or withdraw in our consent ledger.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">3. Soft vs. Hard Credit Enquiries</h2>
          <p>
            Pre-login eligibility estimators on Krediflo run locally in your browser and never pull your credit report.
            A formal credit bureau enquiry (hard pull) is initiated <strong className="text-foreground">only</strong> after
            you provide explicit consent during a loan application.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">4. Security &amp; Encryption</h2>
          <p>
            All traffic is encrypted over HTTPS/TLS. Passwords are stored as salted bcrypt hashes, OTP challenges use
            salted HMAC-SHA256 digests, API integration secrets are encrypted at rest with AES-256-GCM, and PAN numbers
            are masked in customer-facing views.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">5. Your Rights Under the DPDP Act 2023</h2>
          <p>You may request access to your data, correction of inaccuracies, withdrawal of consent, or account/data deletion (subject to statutory lender retention obligations) by writing to <a href={`mailto:${SITE_INFO.grievanceEmail}`} className="text-cyan-500 hover:underline">{SITE_INFO.grievanceEmail}</a>.</p>
        </section>
      </LegalShell>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <SeoHead
        title="Terms of Use"
        description="Terms governing the use of Krediflo's calculators, eligibility tools, and loan facilitation platform."
        path="/terms"
      />
      <LegalShell
        badge={`Updated ${SITE_INFO.policyUpdated}`}
        title="Terms of Use"
        subtitle="Please read these terms carefully before using krediflo.com or submitting a loan application."
        icon={FileText}
      >
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">1. Facilitation Role (Non-Lender Disclosure)</h2>
          <p>
            Krediflo connects borrowers with RBI-regulated banks, Housing Finance Companies (HFCs), and NBFCs. Final loan
            approval, sanctioned amount, interest rate, APR, processing fees, and disbursal timelines are solely determined
            by the respective lending partner and documented in the lender&apos;s Key Fact Statement (KFS).
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">2. Indicative Calculators &amp; Estimates</h2>
          <p>
            EMI calculators, Balance Transfer ROI estimates, LTV gauges, and pre-login eligibility scores are for
            illustrative planning only and do not constitute a binding loan offer or credit sanction.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">3. User Responsibilities</h2>
          <p>
            You agree to provide accurate, lawful information and to submit PAN/KYC details only for yourself or
            co-applicants who have authorized you to do so. Fraudulent or misleading applications may be suspended and
            reported as required by law.
          </p>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">4. Zero Upfront Cash Policy</h2>
          <p>
            Krediflo never asks borrowers to transfer cash or UPI payments to personal accounts to &ldquo;guarantee&rdquo;
            loan approval. Applicable lender processing fees are disclosed directly by the regulated lending partner.
          </p>
        </section>
      </LegalShell>
    </>
  );
}

export function GrievancePage() {
  return (
    <>
      <SeoHead
        title="Grievance Redressal"
        description="Contact Krediflo's Grievance Redressal Officer and view our 3-level escalation matrix."
        path="/grievance-redressal"
      />
      <LegalShell
        badge="Digital Lending & DPDP Support"
        title="Grievance Redressal"
        subtitle="Transparent escalation path for any query about your loan application, data consent, or partner lender experience."
        icon={Scale}
      >
        <Card className="border-cyan-500/30 bg-cyan-500/5">
          <CardContent className="p-6 space-y-2 text-sm">
            <p className="text-xs uppercase tracking-wider font-semibold text-cyan-500">Nodal / Grievance Redressal Officer</p>
            <p className="text-lg font-bold text-foreground">{SITE_INFO.grievanceOfficer.name}</p>
            <p>{SITE_INFO.grievanceOfficer.designation}</p>
            <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-cyan-500" /> <a href={`mailto:${SITE_INFO.grievanceOfficer.email}`} className="text-cyan-500 hover:underline">{SITE_INFO.grievanceOfficer.email}</a></p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-cyan-500" /> {SITE_INFO.registeredOffice}</p>
            <p className="flex items-center gap-2"><Clock className="w-4 h-4 text-cyan-500" /> {SITE_INFO.grievanceOfficer.responseTat}</p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { level: "Level 1 · Support Desk", desc: `Email ${SITE_INFO.supportEmail} with your Loan ID and registered mobile number. Response within 24 business hours.` },
            { level: "Level 2 · Grievance Officer", desc: `If unresolved after 3 business days, escalate to ${SITE_INFO.grievanceEmail}. Target resolution within 7 business days.` },
            { level: "Level 3 · Lender / RBI CMS", desc: "For regulated-lender issues unresolved after 30 days, you may escalate to the lending partner's Nodal Officer or the RBI Ombudsman (cms.rbi.org.in)." },
          ].map((item) => (
            <Card key={item.level} className="border-border/60">
              <CardContent className="p-5 space-y-2">
                <p className="font-bold text-foreground text-sm">{item.level}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </LegalShell>
    </>
  );
}

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="About Krediflo"
        description="Learn how Krediflo combines real-time CIBIL, Account Aggregator, and MCA verification with 40+ Indian lenders."
        path="/about"
      />
      <LegalShell
        badge="About Us"
        title="Built to Make Indian Borrowing Transparent"
        subtitle="One clean platform connecting borrowers and regulated lenders through consent-based data flows."
        icon={Building2}
      >
        <p>
          Traditional loan discovery is slow, opaque, and repetitive—forcing borrowers to upload the same PDFs to
          multiple brokers and accept unexpected hard credit pulls. Krediflo replaces paperwork with structured,
          consent-first verification.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { title: "Consent First", desc: "Every credit fetch and AA statement share is recorded in an immutable DPDP consent ledger." },
            { title: "Lender Transparency", desc: "Compare rate bands, processing fees, max tenure, and TAT across regulated banks, HFCs, and NBFCs." },
            { title: "Real-Time Tracking", desc: "Track your application from submission through docs procurement, bank review, and sanction." },
          ].map((item) => (
            <Card key={item.title} className="border-border/60">
              <CardContent className="p-5 space-y-2">
                <CheckCircle2 className="w-5 h-5 text-cyan-500" />
                <h3 className="font-bold text-foreground">{item.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/lending-partners"><Button>Explore Lending Partners</Button></Link>
          <Link href="/contact"><Button variant="outline">Contact Our Team</Button></Link>
        </div>
      </LegalShell>
    </>
  );
}

export function ContactPage() {
  return (
    <>
      <SeoHead
        title="Contact & Callback"
        description="Speak with a Krediflo loan advisor or request a free callback for Home, LAP, Business, or Personal loans."
        path="/contact"
      />
      <LegalShell
        badge="Support & Advisories"
        title="Contact Krediflo"
        subtitle="Questions about rates, balance transfers, or documentation? Request a callback — no credit score impact."
        icon={Mail}
      >
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3">
            <CallbackForm source="contact_page" />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-border/60">
              <CardContent className="p-6 space-y-4 text-sm">
                <h2 className="text-lg font-bold text-foreground">Direct Contact</h2>
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                  <span>{SITE_INFO.registeredOffice}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-cyan-500 shrink-0" />
                  <a href={`mailto:${SITE_INFO.supportEmail}`} className="text-cyan-500 hover:underline">{SITE_INFO.supportEmail}</a>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-cyan-500 shrink-0" />
                  <span>{SITE_INFO.workingHours}</span>
                </p>
                <div className="pt-3 border-t border-border/60 text-xs text-muted-foreground">
                  Have a complaint or DPDP data request? Visit our{" "}
                  <Link href="/grievance-redressal" className="text-cyan-500 hover:underline">
                    Grievance Redressal
                  </Link>{" "}
                  page.
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </LegalShell>
    </>
  );
}
