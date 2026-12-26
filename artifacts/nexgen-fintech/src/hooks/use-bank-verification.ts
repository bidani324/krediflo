import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { openSafeExternalUrl } from "@/lib/utils";

/** Each applicant has an independent consent and commercial credit request state. */
export function useBankVerification(refetch: () => void) {
  const { toast } = useToast();
  const [aaStage, setAaStage] = useState<
    Record<number, "idle" | "consent" | "fetching" | "done">
  >({});
  const [commCibilFetching, setCommCibilFetching] = useState<
    Record<number, boolean>
  >({});
  const [commCibilBusinessName, setCommCibilBusinessName] = useState<
    Record<number, string>
  >({});

  async function handleAAInit(applicantId: number) {
    setAaStage((p) => ({ ...p, [applicantId]: "consent" }));
    try {
      const res = await fetch("/api/finpass/init", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicantId, consentType: "loan_underwriting" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast({
          title: "AA Init failed",
          description: data.error ?? "Could not initiate consent",
          variant: "destructive",
        });
        setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
        return;
      }
      const { redirectUrl } = data;
      toast({
        title: "Consent link generated",
        description:
          "Share the link with the customer to approve bank data sharing.",
      });
      if (redirectUrl) openSafeExternalUrl(redirectUrl);
      setTimeout(() => refetch(), 3000);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
      setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
    }
  }

  async function handleAAFetchPdf(applicantId: number) {
    setAaStage((p) => ({ ...p, [applicantId]: "fetching" }));
    try {
      const res = await fetch("/api/finpass/fetch-pdf", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicantId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast({
          title: "Fetch failed",
          description: data.error ?? "Could not fetch bank statement",
          variant: "destructive",
        });
        setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
        return;
      }
      toast({
        title: "Bank statement fetch initiated",
        description: "PDF will appear shortly.",
      });
      setAaStage((p) => ({ ...p, [applicantId]: "done" }));
      setTimeout(() => refetch(), 4000);
      setTimeout(() => refetch(), 9000);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
      setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
    }
  }

  async function handleAAFetchJson(applicantId: number) {
    setAaStage((p) => ({ ...p, [applicantId]: "fetching" }));
    try {
      const res = await fetch("/api/finpass/fetch-json", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicantId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast({
          title: "JSON fetch failed",
          description: data.error ?? "Could not fetch JSON report",
          variant: "destructive",
        });
        setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
        return;
      }
      toast({
        title: "JSON report fetch initiated",
        description: "Report will appear shortly.",
      });
      setAaStage((p) => ({ ...p, [applicantId]: "done" }));
      setTimeout(() => refetch(), 4000);
      setTimeout(() => refetch(), 9000);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
      setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
    }
  }

  async function handleAARefresh(applicantId: number) {
    setAaStage((p) => ({ ...p, [applicantId]: "fetching" }));
    try {
      const res = await fetch("/api/finpass/refresh", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicantId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast({
          title: "Refresh failed",
          description: data.error ?? "Unknown error",
          variant: "destructive",
        });
        setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
        return;
      }
      toast({
        title: "Refresh initiated",
        description: "Updated statement will appear shortly.",
      });
      setAaStage((p) => ({ ...p, [applicantId]: "done" }));
      setTimeout(() => refetch(), 4000);
      setTimeout(() => refetch(), 9000);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
      setAaStage((p) => ({ ...p, [applicantId]: "idle" }));
    }
  }

  async function handleCommCibil(applicantId: number, businessName?: string) {
    setCommCibilFetching((p) => ({ ...p, [applicantId]: true }));
    try {
      const res = await fetch("/api/finpass/commercial-cibil", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantId,
          businessName: businessName?.trim() || undefined,
        }),
      });
      const result = await res.json();
      if (result?.ok) {
        toast({
          title: "Commercial CIBIL requested",
          description: "Report will appear shortly.",
        });
        setTimeout(() => refetch(), 4000);
        setTimeout(() => refetch(), 9000);
      } else {
        toast({
          title: "Failed",
          description: result?.error ?? "Unknown error",
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setCommCibilFetching((p) => ({ ...p, [applicantId]: false }));
    }
  }

  return {
    aaStage,
    commCibilFetching,
    commCibilBusinessName,
    setCommCibilBusinessName,
    handleAAInit,
    handleAAFetchPdf,
    handleAAFetchJson,
    handleAARefresh,
    handleCommCibil,
  };
}
