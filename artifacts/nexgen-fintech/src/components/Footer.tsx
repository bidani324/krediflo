import { Link } from "wouter";
import { ShieldCheck, Landmark, Mail, MapPin, Clock } from "lucide-react";
import { LOAN_PRODUCTS } from "@/data/loan-content";
import { SITE_INFO } from "@/data/site-data";
import { KredifloLogo } from "./nav/KredifloLogo";

const COLUMNS = [
  {
    title: "Loan Products",
    links: [...LOAN_PRODUCTS, { href: "/apply", label: "Start Application" }],
  },
  {
    title: "Resources",
    links: [
      { href: "/lending-partners", label: "Lending Partners & Rates" },
      { href: "/guides", label: "Guides & FAQs" },
      { href: "/#calculators", label: "EMI & BT Calculators" },
      { href: "/#eligibility", label: "Quick Eligibility Check" },
      { href: "/about", label: "About Krediflo" },
    ],
  },
  {
    title: "Legal & Trust",
    links: [
      { href: "/privacy-policy", label: "Privacy Policy (DPDP)" },
      { href: "/terms", label: "Terms of Use" },
      { href: "/grievance-redressal", label: "Grievance Redressal" },
      { href: "/contact", label: "Contact & Callback" },
    ],
  },
];

/** Client-side navigation does not scroll to anchors, so do it when already on the page. */
function scrollToAnchor(href: string) {
  const id = href.split("#")[1];
  if (id) document.getElementById(id)?.scrollIntoView();
}

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="kf-footer">
      <div className="kf-footer-inner">
        <div className="kf-footer-top">
          <div className="kf-footer-about">
            <KredifloLogo testId="link-footer-logo" />
            <p>
              API-first loan aggregator &amp; DSA platform helping Indian
              borrowers compare offers from regulated banks, HFCs, and NBFCs
              using consent-based CIBIL, Account Aggregator, and MCA data.
            </p>
            <div className="kf-footer-contact">
              <p>
                <MapPin aria-hidden="true" /> {SITE_INFO.registeredOffice}
              </p>
              <a
                href={`mailto:${SITE_INFO.supportEmail}`}
                data-testid="link-footer-email"
              >
                <Mail aria-hidden="true" /> {SITE_INFO.supportEmail}
              </a>
              <p>
                <Clock aria-hidden="true" /> {SITE_INFO.workingHours}
              </p>
            </div>
          </div>

          <div className="kf-footer-cols">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h3>{col.title}</h3>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        onClick={() => scrollToAnchor(l.href)}
                        data-testid={`link-footer-${l.href.replace(/[/#]/g, "")}`}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                {col.title === "Legal & Trust" && (
                  <div className="kf-footer-trust">
                    <span>
                      <ShieldCheck aria-hidden="true" /> TLS Encrypted
                    </span>
                    <span>
                      <Landmark aria-hidden="true" /> Consent-based AA
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="kf-footer-legal">
          <p>
            <strong>Disclosure:</strong> Krediflo acts as a loan facilitation
            platform / Direct Selling Agent (DSA) and is{" "}
            <strong>not a bank or NBFC</strong>. Final loan approval, interest
            rate, APR, processing fee, and disbursal decisions are made solely
            by our{" "}
            <Link
              href="/lending-partners"
              data-testid="link-footer-disclosure-partners"
            >
              regulated lending partners
            </Link>
            . Indicative pre-eligibility checks do not affect your CIBIL score;
            a formal credit bureau enquiry occurs only with your explicit
            consent during application.
          </p>
          <div className="kf-footer-base">
            <p>
              © {year} {SITE_INFO.legalEntity}. All rights reserved.
            </p>
            <Link href="/admin/login" data-testid="link-footer-admin">
              Admin sign in
            </Link>
            <span>
              Grievance Officer:{" "}
              <Link
                href="/grievance-redressal"
                data-testid="link-footer-grievance-email"
              >
                {SITE_INFO.grievanceEmail}
              </Link>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
