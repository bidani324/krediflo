import { useEffect } from "react";
import { MobileHome } from "@/components/MobileHome";
import { SeoHead } from "@/components/SeoHead";
import { FaqSection } from "@/components/FaqSection";
import {
  QuickEligibilityEstimator,
  SmartBalanceTransferCalculator,
  SmartEmiCalculator,
} from "@/components/SmartCalculators";
import { PRODUCT_FAQS } from "@/data/site-data";
import { HOW_IT_WORKS, LOAN_PRODUCTS } from "@/data/loan-content";
import { HomeHero } from "@/components/home/HomeHero";
import { PartnerBand } from "@/components/home/PartnerBand";
import { KeysSection } from "@/components/home/KeysSection";
import { LoanLedger } from "@/components/home/LoanLedger";
import { StepsStair } from "@/components/home/StepsStair";
import { GuidesPreview } from "@/components/home/GuidesPreview";
import { CallbackBand } from "@/components/home/CallbackBand";
import "@/styles/home.css";

export default function Home() {
  // Arriving from another page via /#calculators or /#eligibility.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <div className="kh">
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
          description:
            "Consent-based loan facilitation platform connecting borrowers with regulated Indian banks, HFCs, and NBFCs.",
        }}
      />

      <HomeHero products={LOAN_PRODUCTS} />
      <PartnerBand />
      <MobileHome products={LOAN_PRODUCTS} steps={HOW_IT_WORKS} />
      <QuickEligibilityEstimator />
      <KeysSection />
      <div className="hidden md:block">
        <LoanLedger products={LOAN_PRODUCTS} idPrefix="row-product" />
      </div>
      <div className="hidden md:block">
        <StepsStair steps={HOW_IT_WORKS} idPrefix="button" />
      </div>

      <section id="calculators" className="kh-calcs">
        <div className="kh-wrap">
          <div className="kh-calcs-head">
            <h2 className="kf-display">Interactive Loan Calculators</h2>
            <p className="kh-lede">
              Adjust sliders for instant EMI, principal-vs-interest breakdown,
              CSV schedules, and true Balance Transfer savings.
            </p>
          </div>
          <div className="kh-calcs-grid">
            <SmartEmiCalculator />
            <SmartBalanceTransferCalculator />
          </div>
        </div>
      </section>

      <GuidesPreview />
      <FaqSection
        items={PRODUCT_FAQS.home}
        title="Frequently Asked Questions"
      />
      <CallbackBand />
    </div>
  );
}
