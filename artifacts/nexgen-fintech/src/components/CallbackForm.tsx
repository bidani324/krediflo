import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, Loader2, PhoneCall } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export function CallbackForm({ source = "contact_page" }: { source?: string }) {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    loanType: "home",
    city: "",
    message: "",
    consentAccepted: false,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.consentAccepted) {
      toast({
        title: "Consent required",
        description: "Please accept the Privacy Policy checkbox so our advisor can contact you.",
        variant: "destructive",
      });
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch("/api/public/callback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, source }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        toast({ title: "Could not submit", description: data.error || "Please check your details.", variant: "destructive" });
        return;
      }
      setDone(true);
      toast({ title: "Callback requested", description: "Our loan advisor will reach out during working hours." });
    } catch {
      toast({ title: "Network error", description: "Please try again shortly.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <Card className="border-emerald-500/30 bg-emerald-500/5">
        <CardContent className="pt-8 pb-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <h3 className="text-xl font-bold">Request Received</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Thank you, {form.name}. A Krediflo loan specialist will call you on <strong>{form.mobile}</strong> during
            working hours (Mon–Sat, 9:30 AM – 6:30 PM IST).
          </p>
          <Button variant="outline" size="sm" onClick={() => setDone(false)}>
            Submit another request
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <PhoneCall className="w-5 h-5 text-cyan-500" /> Request a Free Advisor Callback
        </CardTitle>
        <CardDescription>No CIBIL pull. Discuss rates, balance transfer savings, or documents first.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cb-name">Full Name</Label>
              <Input
                id="cb-name"
                required
                placeholder="Rahul Sharma"
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cb-mobile">Mobile Number</Label>
              <Input
                id="cb-mobile"
                type="tel"
                required
                maxLength={10}
                placeholder="9876543210"
                value={form.mobile}
                onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cb-type">Loan Type</Label>
              <select
                id="cb-type"
                value={form.loanType}
                onChange={(e) => setForm((p) => ({ ...p, loanType: e.target.value }))}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="home">Home Loan</option>
                <option value="lap">Loan Against Property</option>
                <option value="business">Business Loan</option>
                <option value="personal">Personal Loan</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cb-city">City (optional)</Label>
              <Input
                id="cb-city"
                placeholder="New Delhi"
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cb-email">Email (optional)</Label>
              <Input
                id="cb-email"
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cb-msg">How can we help? (optional)</Label>
            <Input
              id="cb-msg"
              placeholder="e.g. Comparing balance transfer for a ₹65L home loan"
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={form.consentAccepted}
              onChange={(e) => setForm((p) => ({ ...p, consentAccepted: e.target.checked }))}
              className="mt-0.5 h-4 w-4 rounded border-border accent-cyan-500"
            />
            <span>
              I consent to Krediflo contacting me regarding my enquiry and agree to the{" "}
              <Link href="/privacy-policy" className="text-cyan-500 hover:underline">Privacy Policy</Link> and{" "}
              <Link href="/terms" className="text-cyan-500 hover:underline">Terms of Use</Link>.
            </span>
          </label>

          <Button type="submit" disabled={submitting} className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white border-0">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <PhoneCall className="w-4 h-4 mr-2" />}
            Request Callback
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
