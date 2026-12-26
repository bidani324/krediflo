import { LOAN_PRODUCTS } from "@/data/loan-content";

export const NAV_PRODUCTS = LOAN_PRODUCTS.map(
  ({ href, label, image, rate }) => ({
    href,
    label,
    image,
    sub: `From ${rate}`,
  }),
);

export const isAdminArea = (location: string) =>
  location.startsWith("/admin") && !location.startsWith("/admin/development");
