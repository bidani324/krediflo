import { IMAGE_BASE } from "@/data/loan-content";
import { Link } from "wouter";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

interface SignInLayoutProps {
  portal: "customer" | "admin";
  title: string;
  description: string;
  children: ReactNode;
}

/** Keep the two portals visually related without sharing any authentication state. */
export function SignInLayout({
  portal,
  title,
  description,
  children,
}: SignInLayoutProps) {
  const admin = portal === "admin";
  return (
    <div className="sign-in-layout page-enter">
      <div className="sign-in-art" aria-hidden="true">
        <img src={`${IMAGE_BASE}${admin ? "reading" : "keys"}.jpg`} alt="" />
      </div>
      <div className="sign-in-column">
        <div className="mb-6">
          <p className="section-label">
            {admin
              ? "Krediflo · Restricted access"
              : "Krediflo · Customer account"}
          </p>
          <h1 className="page-title mt-3" data-testid="text-sign-in-title">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
        {children}
        <div className="mt-5 flex justify-center">
          <Link
            href={admin ? "/login" : "/admin/login"}
            data-testid="link-switch-portal"
            className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {admin ? (
              <>
                <ArrowLeft size={16} />
                Back to user login
              </>
            ) : (
              <>
                <ShieldCheck size={16} />
                Admin sign in
              </>
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
