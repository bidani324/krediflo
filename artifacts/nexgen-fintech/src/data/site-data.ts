/**
 * @fileoverview Centralized public site content: company/compliance metadata,
 * partner lenders transparency matrix, product rate/fee ranges, FAQs, and guides.
 *
 * NOTE: Update `SITE_INFO.legalEntity`, `SITE_INFO.cin`, `SITE_INFO.grievanceOfficer`,
 * and `SITE_INFO.supportPhone` with your exact registered details before going live
 * with regulated lending partners.
 */

export const SITE_INFO = {
  brandName: "Krediflo",
  tagline: "Seamless Credit & Data Flow",
  domain: "https://krediflo.com",
  legalEntity: "Krediflo Financial Technologies",
  cin: "Add CIN / LLPIN / DSA Registration ID",
  registeredOffice: "Lodhi Road, New Delhi – 110003, India",
  supportEmail: "support@krediflo.com",
  grievanceEmail: "grievance@krediflo.com",
  supportPhone: "+91-11-0000-0000",
  workingHours: "Mon–Sat, 9:30 AM – 6:30 PM IST",
  policyVersion: "2026-12-v1",
  policyUpdated: "December 2026",
  grievanceOfficer: {
    name: "Grievance Redressal Officer",
    designation: "Nodal Officer — Digital Lending & DPDP",
    email: "grievance@krediflo.com",
    responseTat: "Acknowledgement within 24 hours · Resolution within 7 business days",
  },
} as const;

export type ProductKey = "home" | "lap" | "business" | "personal";

export interface LendingPartner {
  name: string;
  category: "Bank" | "NBFC" | "HFC";
  products: ProductKey[];
  rateRange: string;
  maxAmount: string;
  maxTenure: string;
  processingFee: string;
  tat: string;
  website: string;
}

export const LENDING_PARTNERS: readonly LendingPartner[] = [
  {
    name: "HDFC Bank",
    category: "Bank",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.40% – 15.50% p.a.",
    maxAmount: "₹10 Cr",
    maxTenure: "30 yrs",
    processingFee: "0.50% – 2.00%",
    tat: "2–5 business days",
    website: "https://www.hdfcbank.com",
  },
  {
    name: "ICICI Bank",
    category: "Bank",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.45% – 16.00% p.a.",
    maxAmount: "₹10 Cr",
    maxTenure: "30 yrs",
    processingFee: "0.50% – 2.25%",
    tat: "2–5 business days",
    website: "https://www.icicibank.com",
  },
  {
    name: "State Bank of India (SBI)",
    category: "Bank",
    products: ["home", "lap", "personal"],
    rateRange: "8.40% – 14.25% p.a.",
    maxAmount: "₹10 Cr",
    maxTenure: "30 yrs",
    processingFee: "0.35% – 1.50%",
    tat: "4–7 business days",
    website: "https://sbi.co.in",
  },
  {
    name: "Axis Bank",
    category: "Bank",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.50% – 16.50% p.a.",
    maxAmount: "₹5 Cr",
    maxTenure: "30 yrs",
    processingFee: "0.50% – 2.00%",
    tat: "2–5 business days",
    website: "https://www.axisbank.com",
  },
  {
    name: "Kotak Mahindra Bank",
    category: "Bank",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.55% – 16.50% p.a.",
    maxAmount: "₹5 Cr",
    maxTenure: "25 yrs",
    processingFee: "0.50% – 2.50%",
    tat: "2–4 business days",
    website: "https://www.kotak.com",
  },
  {
    name: "IDFC First Bank",
    category: "Bank",
    products: ["lap", "business", "personal"],
    rateRange: "9.25% – 17.50% p.a.",
    maxAmount: "₹2 Cr",
    maxTenure: "15 yrs",
    processingFee: "1.00% – 2.50%",
    tat: "1–3 business days",
    website: "https://www.idfcfirstbank.com",
  },
  {
    name: "Punjab National Bank (PNB)",
    category: "Bank",
    products: ["home", "lap", "personal"],
    rateRange: "8.40% – 14.50% p.a.",
    maxAmount: "₹5 Cr",
    maxTenure: "30 yrs",
    processingFee: "0.35% – 1.00%",
    tat: "4–7 business days",
    website: "https://www.pnbindia.in",
  },
  {
    name: "Yes Bank",
    category: "Bank",
    products: ["business", "personal", "lap"],
    rateRange: "10.50% – 18.00% p.a.",
    maxAmount: "₹2 Cr",
    maxTenure: "15 yrs",
    processingFee: "1.00% – 2.50%",
    tat: "2–4 business days",
    website: "https://www.yesbank.in",
  },
  {
    name: "Bajaj Finserv",
    category: "NBFC",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.85% – 18.00% p.a.",
    maxAmount: "₹5 Cr",
    maxTenure: "25 yrs",
    processingFee: "0.50% – 3.00%",
    tat: "1–3 business days",
    website: "https://www.bajajfinserv.in",
  },
  {
    name: "LIC Housing Finance",
    category: "HFC",
    products: ["home", "lap"],
    rateRange: "8.50% – 12.25% p.a.",
    maxAmount: "₹5 Cr",
    maxTenure: "30 yrs",
    processingFee: "0.25% – 1.00%",
    tat: "4–7 business days",
    website: "https://www.lichousing.com",
  },
  {
    name: "Tata Capital",
    category: "NBFC",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.75% – 17.50% p.a.",
    maxAmount: "₹5 Cr",
    maxTenure: "25 yrs",
    processingFee: "0.50% – 2.50%",
    tat: "2–4 business days",
    website: "https://www.tatacapital.com",
  },
  {
    name: "Aditya Birla Finance",
    category: "NBFC",
    products: ["lap", "business", "personal"],
    rateRange: "9.50% – 18.50% p.a.",
    maxAmount: "₹3 Cr",
    maxTenure: "15 yrs",
    processingFee: "1.00% – 2.50%",
    tat: "2–4 business days",
    website: "https://abfl.adityabirlacapital.com",
  },
  {
    name: "L&T Finance",
    category: "NBFC",
    products: ["home", "lap", "business", "personal"],
    rateRange: "8.65% – 17.50% p.a.",
    maxAmount: "₹3 Cr",
    maxTenure: "25 yrs",
    processingFee: "0.50% – 2.50%",
    tat: "2–4 business days",
    website: "https://www.ltfs.com",
  },
  {
    name: "SMFG India Credit",
    category: "NBFC",
    products: ["lap", "business", "personal"],
    rateRange: "10.50% – 20.00% p.a.",
    maxAmount: "₹1.5 Cr",
    maxTenure: "15 yrs",
    processingFee: "1.00% – 3.00%",
    tat: "2–4 business days",
    website: "https://www.smfgindiacredit.com",
  },
  {
    name: "Piramal Finance",
    category: "HFC",
    products: ["home", "lap", "business"],
    rateRange: "9.50% – 16.50% p.a.",
    maxAmount: "₹3 Cr",
    maxTenure: "25 yrs",
    processingFee: "1.00% – 2.50%",
    tat: "3–5 business days",
    website: "https://www.piramalfinance.com",
  },
];

export interface AprSpec {
  rateRange: string;
  aprRange: string;
  processingFee: string;
  tenureRange: string;
  foreclosure: string;
  example: string;
}

export const PRODUCT_APR_SPECS: Record<ProductKey, AprSpec> = {
  home: {
    rateRange: "8.40% – 11.50% p.a.",
    aprRange: "8.55% – 11.95% p.a.",
    processingFee: "0.25% – 1.00% + GST (capped by lender)",
    tenureRange: "5 – 30 years",
    foreclosure: "Nil on floating-rate individual home loans (per RBI norms)",
    example: "For ₹50,00,000 at 8.50% p.a. for 20 years (₹10,000 fee): EMI ₹43,391 · Total interest ₹54,13,879 · Total payable ₹1,04,23,879.",
  },
  lap: {
    rateRange: "9.00% – 14.00% p.a.",
    aprRange: "9.30% – 14.65% p.a.",
    processingFee: "0.50% – 1.50% + GST (+ legal/valuation charges)",
    tenureRange: "3 – 15 years",
    foreclosure: "Nil for floating-rate non-business individual borrowers; 2%–4% on fixed/entity loans",
    example: "For ₹50,00,000 at 9.50% p.a. for 10 years (₹25,000 fee): EMI ₹64,699 · Total interest ₹27,63,855 · Total payable ₹77,88,855.",
  },
  business: {
    rateRange: "11.00% – 20.00% p.a.",
    aprRange: "11.80% – 21.85% p.a.",
    processingFee: "1.00% – 2.50% + GST",
    tenureRange: "12 – 60 months",
    foreclosure: "Typically 2% – 5% of principal after lock-in period",
    example: "For ₹10,00,000 at 13.00% p.a. for 36 months (₹15,000 fee): EMI ₹33,694 · Total interest ₹2,12,982 · Total payable ₹12,27,982.",
  },
  personal: {
    rateRange: "10.50% – 20.00% p.a.",
    aprRange: "11.20% – 21.60% p.a.",
    processingFee: "1.00% – 3.00% + GST",
    tenureRange: "12 – 60 months",
    foreclosure: "Typically 2% – 4% after 6–12 EMIs (varies by lender)",
    example: "For ₹5,00,000 at 11.50% p.a. for 36 months (₹7,500 fee): EMI ₹16,488 · Total interest ₹93,568 · Total payable ₹6,01,068.",
  },
};

export interface FaqItem {
  q: string;
  a: string;
}

export const PRODUCT_FAQS: Record<ProductKey, readonly FaqItem[]> = {
  home: [
    {
      q: "Does checking my eligibility on Krediflo affect my CIBIL score?",
      a: "No. Our pre-login eligibility estimator and soft pre-qualification do not impact your CIBIL score. A formal credit bureau enquiry (hard pull) is triggered only when you explicitly consent and submit a loan application to a lender.",
    },
    {
      q: "When is a Home Loan Balance Transfer worth doing?",
      a: "Usually when your new rate is at least 0.50%–0.75% lower than your current rate and you have 5+ years of tenure remaining. Use the Balance Transfer ROI calculator above with your actual processing and MODT/legal fees to check your exact break-even month.",
    },
    {
      q: "What documents are still required physically?",
      a: "While PAN, CIBIL, and 6-month bank statements are fetched digitally with your consent, banks still inspect original property documents (Sale Deed, link/chain documents, approved building plan, and builder demand letter for under-construction homes).",
    },
    {
      q: "Are there foreclosure charges on floating-rate home loans?",
      a: "Per RBI guidelines, regulated lenders cannot charge foreclosure/prepayment penalties on floating-rate home loans sanctioned to individual borrowers for non-business purposes.",
    },
  ],
  lap: [
    {
      q: "How much Loan Against Property (LTV) can I get?",
      a: "Most partner banks and HFCs lend up to 65%–70% of the assessed market value for residential properties and 50%–60% for commercial or industrial properties, subject to your repayment capacity (FOIR) and independent valuation.",
    },
    {
      q: "Can I use LAP funds for business expansion or debt consolidation?",
      a: "Yes. LAP funds can generally be used for business expansion, working capital, education, medical expenses, or consolidating high-interest debt—excluding speculative purposes.",
    },
    {
      q: "Is MCA verification required for salaried LAP applicants?",
      a: "No. MCA21 verification is used only when the applicant or co-applicant applies as a company, LLP, or director-owned business entity.",
    },
  ],
  business: [
    {
      q: "What is the minimum business vintage required for an unsecured business loan?",
      a: "Most banks and NBFCs prefer at least 2–3 years of operational vintage, though select NBFC partners consider businesses with 1+ year of GST and banking track record.",
    },
    {
      q: "How does MCA21 verification speed up approvals?",
      a: "With your consent, Krediflo retrieves publicly filed company standing and director KYC metadata directly from MCA21, avoiding manual data mismatches that delay underwriting.",
    },
    {
      q: "Will GST returns and audited financials still be needed?",
      a: "Yes. Lenders typically review the last 12–24 months of GST returns and, for turnover above statutory tax-audit thresholds, audited balance sheets and P&L statements.",
    },
  ],
  personal: [
    {
      q: "Is a personal loan really paperless?",
      a: "KYC (PAN/Aadhaar), credit score, and bank statement analysis via Account Aggregator are completely digital. First-time borrowers or edge cases may occasionally be asked for an employment offer letter or recent salary slips.",
    },
    {
      q: "How long does sanction and disbursal actually take?",
      a: "Digital pre-approval and indicative offers take minutes, while final credit underwriting, KYC verification, and disbursal typically complete within 24–48 business hours depending on the lender.",
    },
    {
      q: "What CIBIL score gives the best personal loan rate?",
      a: "A score of 750+ generally unlocks the lowest rate bands (10.50%–13.50% p.a.). Scores between 680–749 may still qualify with NBFC partners at higher risk-adjusted APRs.",
    },
  ],
};

export interface GuideArticle {
  slug: string;
  category: string;
  readTime: string;
  title: string;
  summary: string;
  updated: string;
  sections: { heading: string; body: string[] }[];
}

export const GUIDES: readonly GuideArticle[] = [
  {
    slug: "home-loan-balance-transfer-guide",
    category: "Home Loans",
    readTime: "4 min read",
    title: "When Is a Home Loan Balance Transfer Actually Worth It?",
    summary: "Calculate net savings after processing fees, stamp duty/MODT, and remaining tenure before switching lenders.",
    updated: "December 2026",
    sections: [
      {
        heading: "1. Look beyond the headline interest rate",
        body: [
          "A 0.50%–1.00% drop in interest rate can save lakhs over a 15–20 year home loan, but switching is never completely free. Always factor in processing fees, legal/technical valuation charges, and state-specific Memorandum of Deposit of Title Deed (MODT) fees.",
          "Our Balance Transfer ROI calculator lets you edit the total switching fee so you can see your realistic break-even month before applying.",
        ],
      },
      {
        heading: "2. Remaining tenure matters more than principal alone",
        body: [
          "In the early years of an amortizing loan, a large portion of every EMI goes toward interest. Switching in years 1–8 maximizes savings. In the final 2–3 years, switching fees often outweigh the interest saved.",
        ],
      },
      {
        heading: "3. Negotiate with your existing lender first",
        body: [
          "Ask your current bank for a rate conversion (repo-linked spread reduction). Sometimes paying a small conversion fee gives you nearly the same benefit with zero property-document movement.",
        ],
      },
    ],
  },
  {
    slug: "cibil-soft-vs-hard-enquiry",
    category: "Credit Score",
    readTime: "3 min read",
    title: "Soft vs. Hard CIBIL Enquiries: What Affects Your Score?",
    summary: "Understand the difference between checking your own eligibility and submitting multiple formal loan applications.",
    updated: "December 2026",
    sections: [
      {
        heading: "What is a soft enquiry?",
        body: [
          "A soft enquiry happens when you check your own credit score or run an indicative pre-eligibility estimate. It does NOT lower your credit score and is not visible as credit-seeking behavior to other lenders.",
        ],
      },
      {
        heading: "What is a hard enquiry?",
        body: [
          "When you formally consent and apply for a loan, the lender pulls your bureau report to underwrite the file. Multiple hard enquiries across different lenders within a few weeks can temporarily dip your score.",
          "Krediflo recommends pre-checking eligibility first and applying selectively to lenders where your FOIR, income, and credit band match strongly.",
        ],
      },
    ],
  },
  {
    slug: "account-aggregator-explained",
    category: "Digital Lending",
    readTime: "3 min read",
    title: "How RBI's Account Aggregator Replaces Bank Statement PDFs",
    summary: "Encrypted, consent-based bank statement sharing with granular revocation control.",
    updated: "December 2026",
    sections: [
      {
        heading: "You stay in control of every share",
        body: [
          "Account Aggregators (AAs) are RBI-regulated entities that act as encrypted data blind couriers. They cannot read, store, or resell your bank transactions—they only transmit signed statements after you approve an explicit consent request.",
        ],
      },
      {
        heading: "Why lenders prefer AA over uploaded PDFs",
        body: [
          "Uploaded PDFs often trigger manual fraud checks or requests for password-protected copies. Direct AA feeds are digitally signed at source, cutting verification time from days to minutes.",
        ],
      },
    ],
  },
  {
    slug: "lap-vs-business-loan",
    category: "MSME & Property",
    readTime: "4 min read",
    title: "Loan Against Property vs. Unsecured Business Loan: Which Fits Better?",
    summary: "Compare interest rates, collateral requirements, sanction sizes, and turnaround times for funding growth.",
    updated: "December 2026",
    sections: [
      {
        heading: "Choose LAP for lower rates & larger tickets",
        body: [
          "If you own residential or commercial property and need ₹50L+ for a 7–15 year horizon, LAP typically offers 2%–7% lower APR than unsecured business loans.",
        ],
      },
      {
        heading: "Choose Unsecured Business Loan for speed",
        body: [
          "If you need working capital quickly (up to ₹75L) without pledging property or waiting on legal/valuation reports, an unsecured business loan verified via GST, banking, and MCA21 moves significantly faster.",
        ],
      },
    ],
  },
];
