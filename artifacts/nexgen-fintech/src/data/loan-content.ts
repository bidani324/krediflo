import type { ProductKey } from "./site-data";

export const IMAGE_BASE = `${import.meta.env.BASE_URL}images/krediflo/`;

export interface LoanProduct {
  kind: ProductKey;
  short: string;
  label: string;
  rate: string;
  highlight: string;
  description: string;
  href: string;
  image: string;
}

export interface LoanStep {
  step: string;
  title: string;
  desc: string;
}

export const PRODUCTS_BY_KEY: Record<ProductKey, LoanProduct> = {
  home: {
    kind: "home",
    short: "Home",
    label: "Home Loan",
    rate: "8.40% p.a.",
    highlight: "New purchase & balance transfer",
    description:
      "Buy a home or compare the cost of moving your existing loan to another lender.",
    href: "/home-loan",
    image: `${IMAGE_BASE}scene-home.jpg`,
  },
  lap: {
    kind: "lap",
    short: "Property",
    label: "Loan Against Property",
    rate: "9.00% p.a.",
    highlight: "High value, lower interest",
    description:
      "Unlock equity from residential or commercial property for business expansion or long-term goals.",
    href: "/lap",
    image: `${IMAGE_BASE}scene-property.jpg`,
  },
  business: {
    kind: "business",
    short: "Business",
    label: "Business Loan",
    rate: "11.00% p.a.",
    highlight: "MCA-verified processing",
    description:
      "Explore funding for your business using your company, GST and bank details.",
    href: "/business-loan",
    image: `${IMAGE_BASE}scene-business.jpg`,
  },
  personal: {
    kind: "personal",
    short: "Personal",
    label: "Personal Loan",
    rate: "10.50% p.a.",
    highlight: "Instant eligibility estimate",
    description:
      "Apply online with CIBIL and Account Aggregator verification, whether salaried or self-employed.",
    href: "/personal-loan",
    image: `${IMAGE_BASE}scene-personal.jpg`,
  },
};

export const LOAN_PRODUCTS = Object.values(PRODUCTS_BY_KEY);

export const HOW_IT_WORKS: LoanStep[] = [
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
