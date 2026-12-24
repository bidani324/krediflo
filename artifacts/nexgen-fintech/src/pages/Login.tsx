import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { SeoHead } from "@/components/SeoHead";
import { SITE_INFO } from "@/data/site-data";
import {
  Loader2, ArrowRight, UserPlus, LogIn, Eye, EyeOff,
  Info, KeyRound, Smartphone, ShieldCheck,
} from "lucide-react";

type Tab = "login" | "register" | "otp" | "forgot";

export default function Login() {
  const [tab, setTab] = useState<Tab>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpStatus, setOtpStatus] = useState<{ smsConfigured: boolean; emailConfigured: boolean } | null>(null);
  const { loginUser } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const nextPath = searchParams?.get("next");
  const safeNext = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  const [loginForm, setLoginForm] = useState({ mobile: "", password: "" });
  const [otpForm, setOtpForm] = useState({ mobile: "", code: "" });
  const [forgotForm, setForgotForm] = useState({ mobile: "", code: "", newPassword: "", sent: false });
  const [regForm, setRegForm] = useState({
    firstName: "",
    lastName: "",
    mobile: "",
    pan: "",
    address: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
    notificationsConsent: true,
  });

  useEffect(() => {
    fetch("/api/auth/otp/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setOtpStatus(d))
      .catch(() => null);
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Login failed", description: data.error, variant: "destructive" });
        return;
      }
      loginUser(data.user);
      toast({ title: "Welcome back!", description: `Hello, ${data.user.firstName}` });
      navigate(safeNext);
    } catch {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!regForm.termsAccepted) {
      toast({
        title: "Consent required",
        description: "Please agree to the Terms of Use and Privacy Policy to continue.",
        variant: "destructive",
      });
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (regForm.password.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword: _cp, ...body } = regForm;
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...body,
          pan: body.pan.trim() ? body.pan.trim().toUpperCase() : undefined,
          policyVersion: SITE_INFO.policyVersion,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Registration failed", description: data.error, variant: "destructive" });
        return;
      }
      loginUser(data.user);
      toast({ title: "Account created!", description: `Welcome, ${data.user.firstName}!` });
      navigate(safeNext);
    } catch {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp() {
    if (!/^[6-9]\d{9}$/.test(otpForm.mobile)) {
      toast({ title: "Enter a valid 10-digit mobile number", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: otpForm.mobile, channel: "sms", purpose: "login" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "OTP unavailable", description: data.error, variant: "destructive" });
        return;
      }
      setOtpSent(true);
      toast({ title: "OTP sent", description: data.message });
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ mobile: otpForm.mobile, code: otpForm.code, purpose: "login" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Verification failed", description: data.error, variant: "destructive" });
        return;
      }
      loginUser(data.user);
      toast({ title: "Signed in!", description: `Hello, ${data.user.firstName}` });
      navigate(safeNext);
    } catch {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSend() {
    if (!/^[6-9]\d{9}$/.test(forgotForm.mobile)) {
      toast({ title: "Enter a valid 10-digit mobile number", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile: forgotForm.mobile, channel: "sms" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Reset unavailable", description: data.error, variant: "destructive" });
        return;
      }
      setForgotForm((p) => ({ ...p, sent: true }));
      toast({ title: "Code requested", description: data.message });
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile: forgotForm.mobile,
          code: forgotForm.code,
          newPassword: forgotForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Reset failed", description: data.error, variant: "destructive" });
        return;
      }
      toast({ title: "Password updated", description: "Please sign in with your new password." });
      setTab("login");
      setForgotForm({ mobile: "", code: "", newPassword: "", sent: false });
    } catch {
      toast({ title: "Error", description: "Something went wrong", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-background px-4 py-14">
      <SeoHead
        title="Sign In or Create Account"
        description="Sign in to Krediflo to apply for loans, manage DPDP consents, and track lender approval status live."
        path="/login"
      />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold tracking-tight inline-flex items-center justify-center gap-2.5">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="shrink-0" aria-hidden="true">
              <rect width="32" height="32" rx="7" fill="#0F172A" />
              <line x1="9" y1="7" x2="9" y2="25" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="9" y1="16" x2="20" y2="7" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="9" y1="16" x2="22" y2="25" stroke="url(#lkf)" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="17" y1="24" x2="24" y2="27" stroke="#00D2FF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
              <defs>
                <linearGradient id="lkf" x1="9" y1="16" x2="22" y2="25" gradientUnits="userSpaceOnUse">
                  <stop stopColor="white" />
                  <stop offset="1" stopColor="#00D2FF" />
                </linearGradient>
              </defs>
            </svg>
            <span className="inline-flex">
              <span>Kredi</span>
              <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">flo</span>
            </span>
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">Seamless Data. Effortless Credit.</p>
        </div>

        {nextPath && (
          <div className="mb-4 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-foreground flex items-start gap-2">
            <Info className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
            <span>
              {nextPath.startsWith("/apply")
                ? "Sign in or create a quick account (no PAN needed yet) to start your loan application."
                : "Sign in to view your dashboard and track your loan applications."}
            </span>
          </div>
        )}

        <Card className="border-border/60 shadow-xl">
          <CardHeader className="pb-4">
            <div className="flex rounded-xl bg-muted p-1 gap-1">
              {(["login", "register"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 min-h-[42px] rounded-lg text-sm font-medium transition-all duration-200 ${
                    tab === t || (t === "login" && (tab === "otp" || tab === "forgot"))
                      ? "bg-background shadow text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t === "login" ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {t === "login" ? "Sign In" : "Create Account"}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent>
            <AnimatePresence mode="wait">
              {tab === "login" && (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleLogin}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="mobile">Mobile Number</Label>
                    <Input
                      id="mobile"
                      type="tel"
                      placeholder="9876543210"
                      value={loginForm.mobile}
                      onChange={(e) => setLoginForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
                      required
                      maxLength={10}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      <button
                        type="button"
                        onClick={() => setTab("forgot")}
                        className="text-xs text-cyan-500 hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={loginForm.password}
                        onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
                        required
                        className="h-11 pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-0 top-0 bottom-0 w-11 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <LogIn className="w-4 h-4 mr-2" />}
                    Sign In
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-10 text-xs gap-2"
                    onClick={() => setTab("otp")}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Sign in with OTP {otpStatus && !otpStatus.smsConfigured ? "(Gateway setup required)" : ""}
                  </Button>
                  <p className="text-center text-[11px] text-muted-foreground">
                    By signing in, you agree to our{" "}
                    <Link href="/terms" className="text-cyan-500 hover:underline">Terms</Link> &amp;{" "}
                    <Link href="/privacy-policy" className="text-cyan-500 hover:underline">Privacy Policy</Link>.
                  </p>
                </motion.form>
              )}

              {tab === "otp" && (
                <motion.form
                  key="otp"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleVerifyOtp}
                  className="space-y-4"
                >
                  {otpStatus && !otpStatus.smsConfigured && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                      SMS OTP gateway is not configured yet. Admins can connect any SMS/WhatsApp/Email OTP relay in{" "}
                      <strong>Admin → Development</strong>. Please use password sign-in for now.
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="otp-mobile">Registered Mobile Number</Label>
                    <div className="flex gap-2">
                      <Input
                        id="otp-mobile"
                        type="tel"
                        maxLength={10}
                        placeholder="9876543210"
                        value={otpForm.mobile}
                        onChange={(e) => setOtpForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
                        required
                      />
                      <Button type="button" variant="outline" onClick={handleRequestOtp} disabled={loading}>
                        {otpSent ? "Resend" : "Send OTP"}
                      </Button>
                    </div>
                  </div>
                  {otpSent && (
                    <div className="space-y-1.5">
                      <Label htmlFor="otp-code">6-Digit OTP</Label>
                      <Input
                        id="otp-code"
                        maxLength={6}
                        placeholder="123456"
                        className="font-mono tracking-widest"
                        value={otpForm.code}
                        onChange={(e) => setOtpForm((p) => ({ ...p, code: e.target.value.replace(/\D/g, "") }))}
                        required
                      />
                    </div>
                  )}
                  <Button type="submit" className="w-full h-11" disabled={loading || !otpSent}>
                    Verify &amp; Sign In
                  </Button>
                  <button
                    type="button"
                    onClick={() => setTab("login")}
                    className="w-full text-xs text-muted-foreground hover:text-foreground"
                  >
                    ← Back to Password Sign In
                  </button>
                </motion.form>
              )}

              {tab === "forgot" && (
                <motion.form
                  key="forgot"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleResetPassword}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <KeyRound className="w-4 h-4 text-cyan-500" /> Reset Password
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="fg-mobile">Registered Mobile Number</Label>
                    <div className="flex gap-2">
                      <Input
                        id="fg-mobile"
                        type="tel"
                        maxLength={10}
                        placeholder="9876543210"
                        value={forgotForm.mobile}
                        onChange={(e) => setForgotForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
                        required
                      />
                      <Button type="button" variant="outline" onClick={handleForgotSend} disabled={loading}>
                        Send Code
                      </Button>
                    </div>
                  </div>
                  {forgotForm.sent && (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="fg-code">6-Digit Verification Code</Label>
                        <Input
                          id="fg-code"
                          maxLength={6}
                          className="font-mono tracking-widest"
                          value={forgotForm.code}
                          onChange={(e) => setForgotForm((p) => ({ ...p, code: e.target.value.replace(/\D/g, "") }))}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="fg-pass">New Password (min 8 chars)</Label>
                        <Input
                          id="fg-pass"
                          type="password"
                          value={forgotForm.newPassword}
                          onChange={(e) => setForgotForm((p) => ({ ...p, newPassword: e.target.value }))}
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full h-11" disabled={loading}>
                        Update Password
                      </Button>
                    </>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Need help resetting? Email{" "}
                    <a href={`mailto:${SITE_INFO.supportEmail}`} className="text-cyan-500 hover:underline">
                      {SITE_INFO.supportEmail}
                    </a>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("login")}
                    className="w-full text-xs text-muted-foreground hover:text-foreground"
                  >
                    ← Back to Sign In
                  </button>
                </motion.form>
              )}

              {tab === "register" && (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18 }}
                  onSubmit={handleRegister}
                  className="space-y-3.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>First Name</Label>
                      <Input
                        placeholder="Rahul"
                        value={regForm.firstName}
                        onChange={(e) => setRegForm((p) => ({ ...p, firstName: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Last Name</Label>
                      <Input
                        placeholder="Sharma"
                        value={regForm.lastName}
                        onChange={(e) => setRegForm((p) => ({ ...p, lastName: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Mobile Number</Label>
                    <Input
                      type="tel"
                      placeholder="9876543210"
                      value={regForm.mobile}
                      onChange={(e) => setRegForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
                      required
                      maxLength={10}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>PAN Number <span className="text-xs text-muted-foreground font-normal">(Optional — add later when applying)</span></Label>
                    <Input
                      placeholder="ABCDE1234F"
                      value={regForm.pan}
                      onChange={(e) => setRegForm((p) => ({ ...p, pan: e.target.value.toUpperCase() }))}
                      maxLength={10}
                      className="font-mono tracking-wider"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Password</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Min 8 characters"
                        value={regForm.password}
                        onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                        required
                        className="h-11 pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-0 top-0 bottom-0 w-11 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Confirm Password</Label>
                    <Input
                      type="password"
                      placeholder="Re-enter password"
                      value={regForm.confirmPassword}
                      onChange={(e) => setRegForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="space-y-2 pt-1 text-xs text-muted-foreground">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regForm.termsAccepted}
                        onChange={(e) => setRegForm((p) => ({ ...p, termsAccepted: e.target.checked }))}
                        className="mt-0.5 h-4 w-4 accent-cyan-500"
                      />
                      <span>
                        I agree to Krediflo&apos;s{" "}
                        <Link href="/terms" className="text-cyan-500 hover:underline">Terms of Use</Link> and{" "}
                        <Link href="/privacy-policy" className="text-cyan-500 hover:underline">Privacy Policy</Link>,
                        and consent to processing my account data under the DPDP Act 2023. (No credit score pull at sign-up.)
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={regForm.notificationsConsent}
                        onChange={(e) => setRegForm((p) => ({ ...p, notificationsConsent: e.target.checked }))}
                        className="mt-0.5 h-4 w-4 accent-cyan-500"
                      />
                      <span>Send me loan status alerts via SMS, WhatsApp, or email (optional).</span>
                    </label>
                  </div>

                  <Button type="submit" className="w-full h-11" disabled={loading}>
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                    Create Account
                  </Button>
                  <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-cyan-500" /> Recorded in your DPDP consent ledger
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
