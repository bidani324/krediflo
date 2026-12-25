import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SeoHead } from "@/components/SeoHead";
import { SITE_INFO } from "@/data/site-data";
import {
  Loader2, ArrowRight, UserPlus, LogIn, Eye, EyeOff,
  Info, KeyRound, Smartphone, ShieldCheck, AlertTriangle,
} from "lucide-react";

type Mode = "login" | "register" | "otp" | "forgot";

export default function Login() {
  const [mode, setMode] = useState<Mode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpStatus, setOtpStatus] = useState<{ smsConfigured: boolean; emailConfigured: boolean } | null>(null);
  const { loginUser } = useAuth();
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
        toast.error("Login failed", { description: data.error });
        return;
      }
      loginUser(data.user);
      toast.success("Welcome back!", { description: `Hello, ${data.user.firstName}` });
      navigate(safeNext);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!regForm.termsAccepted) {
      toast.error("Consent required", {
        description: "Please agree to the Terms of Use and Privacy Policy to continue.",
      });
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    if (regForm.password.length < 8) {
      toast.error("Password must be at least 8 characters");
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
        toast.error("Registration failed", { description: data.error });
        return;
      }
      loginUser(data.user);
      toast.success("Account created!", { description: `Welcome, ${data.user.firstName}!` });
      navigate(safeNext);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp() {
    if (!/^[6-9]\d{9}$/.test(otpForm.mobile)) {
      toast.error("Enter a valid 10-digit mobile number");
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
        toast.error("OTP unavailable", { description: data.error });
        return;
      }
      setOtpSent(true);
      toast.success("OTP sent", { description: data.message });
    } catch {
      toast.error("Network error");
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
        toast.error("Verification failed", { description: data.error });
        return;
      }
      loginUser(data.user);
      toast.success("Signed in!", { description: `Hello, ${data.user.firstName}` });
      navigate(safeNext);
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSend() {
    if (!/^[6-9]\d{9}$/.test(forgotForm.mobile)) {
      toast.error("Enter a valid 10-digit mobile number");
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
        toast.error("Reset unavailable", { description: data.error });
        return;
      }
      setForgotForm((p) => ({ ...p, sent: true }));
      toast.success("Code requested", { description: data.message });
    } catch {
      toast.error("Network error");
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
        toast.error("Reset failed", { description: data.error });
        return;
      }
      toast.success("Password updated", { description: "Please sign in with your new password." });
      setMode("login");
      setForgotForm({ mobile: "", code: "", newPassword: "", sent: false });
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const activeTab = mode === "register" ? "register" : "login";

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-background px-4 py-14">
      <SeoHead
        title="Sign In or Create Account"
        description="Sign in to Krediflo to apply for loans, manage DPDP consents, and track lender approval status live."
        path="/login"
      />
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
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
              <span className="text-primary">flo</span>
            </span>
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm">Seamless Data. Effortless Credit.</p>
        </div>

        {nextPath && (
          <Alert className="border-primary/25 bg-primary/5">
            <Info className="h-4 w-4 text-primary" />
            <AlertDescription className="text-xs leading-relaxed">
              {nextPath.startsWith("/apply")
                ? "Sign in or create a quick account (no PAN needed yet) to start your loan application."
                : "Sign in to view your dashboard and track your loan applications."}
            </AlertDescription>
          </Alert>
        )}

        <Card className="border-border shadow-md">
          <Tabs value={activeTab} onValueChange={(v) => setMode(v as Mode)}>
            <CardHeader className="pb-4">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login" className="gap-1.5">
                  <LogIn className="w-3.5 h-3.5" /> Sign In
                </TabsTrigger>
                <TabsTrigger value="register" className="gap-1.5">
                  <UserPlus className="w-3.5 h-3.5" /> Create Account
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent>
              <TabsContent value="login" className="mt-0 space-y-4">
                {mode === "login" && (
                  <form onSubmit={handleLogin} className="space-y-4">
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
                          onClick={() => setMode("forgot")}
                          className="text-xs text-primary font-medium hover:underline"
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
                          className="pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center text-muted-foreground hover:text-foreground"
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <Button type="submit" className="w-full gap-2" disabled={loading}>
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                      Sign In
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full text-xs gap-2"
                      onClick={() => setMode("otp")}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Sign in with OTP
                      {otpStatus && !otpStatus.smsConfigured ? " (Gateway setup required)" : ""}
                    </Button>
                    <p className="text-center text-xs text-muted-foreground">
                      By signing in, you agree to our{" "}
                      <Link href="/terms" className="text-primary hover:underline">Terms</Link> &amp;{" "}
                      <Link href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</Link>.
                    </p>
                  </form>
                )}

                {mode === "otp" && (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    {otpStatus && !otpStatus.smsConfigured && (
                      <Alert className="border-amber-500/30 bg-amber-500/10">
                        <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                        <AlertDescription className="text-xs text-amber-800 dark:text-amber-300">
                          SMS OTP gateway is not configured yet. Admins can connect any SMS/WhatsApp/Email OTP relay in{" "}
                          <strong>Admin → Development</strong>. Please use password sign-in for now.
                        </AlertDescription>
                      </Alert>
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
                      <div className="space-y-2 flex flex-col items-center">
                        <Label htmlFor="otp-code" className="self-start">6-Digit OTP</Label>
                        <InputOTP
                          id="otp-code"
                          maxLength={6}
                          value={otpForm.code}
                          onChange={(code) => setOtpForm((p) => ({ ...p, code }))}
                        >
                          <InputOTPGroup>
                            {[0, 1, 2, 3, 4, 5].map((index) => (
                              <InputOTPSlot key={index} index={index} />
                            ))}
                          </InputOTPGroup>
                        </InputOTP>
                      </div>
                    )}
                    <Button type="submit" className="w-full" disabled={loading || !otpSent || otpForm.code.length < 6}>
                      Verify &amp; Sign In
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="w-full text-xs" onClick={() => setMode("login")}>
                      ← Back to Password Sign In
                    </Button>
                  </form>
                )}

                {mode === "forgot" && (
                  <form onSubmit={handleResetPassword} className="space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <KeyRound className="w-4 h-4 text-primary" /> Reset Password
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
                        <div className="space-y-2 flex flex-col items-center">
                          <Label htmlFor="fg-code" className="self-start">6-Digit Verification Code</Label>
                          <InputOTP
                            id="fg-code"
                            maxLength={6}
                            value={forgotForm.code}
                            onChange={(code) => setForgotForm((p) => ({ ...p, code }))}
                          >
                            <InputOTPGroup>
                              {[0, 1, 2, 3, 4, 5].map((index) => (
                                <InputOTPSlot key={index} index={index} />
                              ))}
                            </InputOTPGroup>
                          </InputOTP>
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
                        <Button type="submit" className="w-full" disabled={loading || forgotForm.code.length < 6}>
                          Update Password
                        </Button>
                      </>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Need help resetting? Email{" "}
                      <a href={`mailto:${SITE_INFO.supportEmail}`} className="text-primary hover:underline">
                        {SITE_INFO.supportEmail}
                      </a>.
                    </p>
                    <Button type="button" variant="ghost" size="sm" className="w-full text-xs" onClick={() => setMode("login")}>
                      ← Back to Sign In
                    </Button>
                  </form>
                )}
              </TabsContent>

              <TabsContent value="register" className="mt-0">
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-first">First Name</Label>
                      <Input
                        id="reg-first"
                        placeholder="Rahul"
                        value={regForm.firstName}
                        onChange={(e) => setRegForm((p) => ({ ...p, firstName: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="reg-last">Last Name</Label>
                      <Input
                        id="reg-last"
                        placeholder="Sharma"
                        value={regForm.lastName}
                        onChange={(e) => setRegForm((p) => ({ ...p, lastName: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-mobile">Mobile Number</Label>
                    <Input
                      id="reg-mobile"
                      type="tel"
                      placeholder="9876543210"
                      value={regForm.mobile}
                      onChange={(e) => setRegForm((p) => ({ ...p, mobile: e.target.value.replace(/\D/g, "") }))}
                      required
                      maxLength={10}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-pan">
                      PAN Number{" "}
                      <span className="text-xs text-muted-foreground font-normal">
                        (Optional — add later when applying)
                      </span>
                    </Label>
                    <Input
                      id="reg-pan"
                      placeholder="ABCDE1234F"
                      value={regForm.pan}
                      onChange={(e) => setRegForm((p) => ({ ...p, pan: e.target.value.toUpperCase() }))}
                      maxLength={10}
                      className="font-mono tracking-wider"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-password">Password</Label>
                    <div className="relative">
                      <Input
                        id="reg-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Min 8 characters"
                        value={regForm.password}
                        onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                        required
                        className="pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-confirm">Confirm Password</Label>
                    <Input
                      id="reg-confirm"
                      type="password"
                      placeholder="Re-enter password"
                      value={regForm.confirmPassword}
                      onChange={(e) => setRegForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        id="reg-terms"
                        checked={regForm.termsAccepted}
                        onCheckedChange={(checked) =>
                          setRegForm((p) => ({ ...p, termsAccepted: checked === true }))
                        }
                        className="mt-0.5"
                      />
                      <Label htmlFor="reg-terms" className="text-xs font-normal leading-relaxed text-muted-foreground cursor-pointer">
                        I agree to Krediflo&apos;s{" "}
                        <Link href="/terms" className="text-primary font-medium hover:underline">Terms of Use</Link> and{" "}
                        <Link href="/privacy-policy" className="text-primary font-medium hover:underline">Privacy Policy</Link>,
                        and consent to processing my account data under the DPDP Act 2023. (No credit score pull at sign-up.)
                      </Label>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Checkbox
                        id="reg-notify"
                        checked={regForm.notificationsConsent}
                        onCheckedChange={(checked) =>
                          setRegForm((p) => ({ ...p, notificationsConsent: checked === true }))
                        }
                        className="mt-0.5"
                      />
                      <Label htmlFor="reg-notify" className="text-xs font-normal leading-relaxed text-muted-foreground cursor-pointer">
                        Send me loan status alerts via SMS, WhatsApp, or email (optional).
                      </Label>
                    </div>
                  </div>

                  <Button type="submit" className="w-full gap-2" disabled={loading}>
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                    Create Account
                  </Button>
                  <p className="text-center text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Recorded in your DPDP consent ledger
                  </p>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
