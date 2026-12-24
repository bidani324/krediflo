import { Link } from "wouter";
import { ShieldCheck, Landmark, Mail, MapPin, Phone } from "lucide-react";
import { SITE_INFO } from "@/data/site-data";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#030d1a] text-slate-300 border-t border-cyan-900/30 pb-20 md:pb-0">
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & contact */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <rect width="32" height="32" rx="8" fill="#0F172A" />
                <line x1="10" y1="8" x2="10" y2="24" stroke="white" strokeWidth="3" strokeLinecap="round" />
                <line x1="10" y1="16" x2="23" y2="8" stroke="white" strokeWidth="3" strokeLinecap="round" />
                <path d="M10 16 Q16 21 23 24" stroke="#00D2FF" strokeWidth="3" strokeLinecap="round" fill="none" />
              </svg>
              <span className="font-bold text-lg tracking-tight text-white">
                Kredi<span className="text-cyan-400">flo</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              API-first loan aggregator &amp; DSA platform helping Indian borrowers compare offers from
              regulated banks, HFCs, and NBFCs using consent-based CIBIL, Account Aggregator, and MCA data.
            </p>
            <div className="space-y-2 text-xs text-slate-300">
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <span>{SITE_INFO.registeredOffice}</span>
              </p>
              <a href={`mailto:${SITE_INFO.supportEmail}`} className="flex items-center gap-2 hover:text-cyan-400 transition-colors">
                <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{SITE_INFO.supportEmail}</span>
              </a>
              <p className="flex items-center gap-2 text-slate-400">
                <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>{SITE_INFO.workingHours}</span>
              </p>
            </div>
          </div>

          {/* Loan products */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">Loan Products</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/home-loan" className="hover:text-cyan-400 transition-colors">Home Loan</Link></li>
              <li><Link href="/lap" className="hover:text-cyan-400 transition-colors">Loan Against Property</Link></li>
              <li><Link href="/business-loan" className="hover:text-cyan-400 transition-colors">Business Loan</Link></li>
              <li><Link href="/personal-loan" className="hover:text-cyan-400 transition-colors">Personal Loan</Link></li>
              <li><Link href="/apply" className="hover:text-cyan-400 transition-colors">Start Application</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">Resources</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/lending-partners" className="hover:text-cyan-400 transition-colors">Lending Partners &amp; Rates</Link></li>
              <li><Link href="/guides" className="hover:text-cyan-400 transition-colors">Guides &amp; FAQs</Link></li>
              <li><Link href="/#calculators" className="hover:text-cyan-400 transition-colors">EMI &amp; BT Calculators</Link></li>
              <li><Link href="/#eligibility" className="hover:text-cyan-400 transition-colors">Quick Eligibility Check</Link></li>
              <li><Link href="/about" className="hover:text-cyan-400 transition-colors">About Krediflo</Link></li>
            </ul>
          </div>

          {/* Legal & Compliance */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">Legal &amp; Trust</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li><Link href="/privacy-policy" className="hover:text-cyan-400 transition-colors">Privacy Policy (DPDP)</Link></li>
              <li><Link href="/terms" className="hover:text-cyan-400 transition-colors">Terms of Use</Link></li>
              <li><Link href="/grievance-redressal" className="hover:text-cyan-400 transition-colors">Grievance Redressal</Link></li>
              <li><Link href="/contact" className="hover:text-cyan-400 transition-colors">Contact &amp; Callback</Link></li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/70 px-2.5 py-1">
                <ShieldCheck className="w-3 h-3 text-cyan-400" /> TLS Encrypted
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/70 px-2.5 py-1">
                <Landmark className="w-3 h-3 text-cyan-400" /> Consent-based AA
              </span>
            </div>
          </div>
        </div>

        {/* Regulatory disclosure strip */}
        <div className="mt-10 pt-6 border-t border-slate-800/80 space-y-3 text-xs text-slate-400 leading-relaxed">
          <p>
            <strong className="text-slate-200">Disclosure:</strong> Krediflo acts as a loan facilitation platform /
            Direct Selling Agent (DSA) and is <strong className="text-slate-200">not a bank or NBFC</strong>. Final loan
            approval, interest rate, APR, processing fee, and disbursal decisions are made solely by our{" "}
            <Link href="/lending-partners" className="text-cyan-400 hover:underline">
              regulated lending partners
            </Link>
            . Indicative pre-eligibility checks do not affect your CIBIL score; a formal credit bureau enquiry occurs
            only with your explicit consent during application.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-400">
            <p>© {year} {SITE_INFO.legalEntity}. All rights reserved.</p>
            <p>
              Grievance Officer:{" "}
              <Link href="/grievance-redressal" className="text-cyan-400 hover:underline">
                {SITE_INFO.grievanceEmail}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
