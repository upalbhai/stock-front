"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, AlertCircle, Lock, Eye, EyeOff, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/components/auth/auth-provider";
import { getErrorMessage } from "@/lib/error";
import { APP_ROUTES } from "@/lib/routes";

type LoginStep = "email" | "password" | "otp";

export default function LoginPage() {
  const router = useRouter();
  const { loginWithEmail, checkEmail, register, sendOtp, verifyOtp, forgotPassword, resetPassword } = useAuth();

  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">("login");
  const [loginStep, setLoginStep] = useState<LoginStep>("email");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    code: "",
    businessName: "",
    outletName: "",
    agentCode: "",
  });

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlRef = params.get("ref") || params.get("agentCode");
    const urlMode = params.get("mode");

    if (urlRef) {
      setForm((prev) => ({ ...prev, agentCode: urlRef.toUpperCase().trim() }));
      setMode("register");
    } else if (urlMode === "register") {
      setMode("register");
    }

    const urlEmail = params.get("email");
    const urlCode = params.get("code");
    if (urlEmail && urlCode) {
      setForm((prev) => ({ ...prev, email: urlEmail, code: urlCode }));
      setLoginStep("otp");
      setLoading(true);
      setSuccess("Verifying your login link...");
      verifyOtp({ email: urlEmail, code: urlCode })
        .then((res: any) => {
          if (res?.message && !res?.token && !res?.user) {
            setError(res.message);
          } else {
            const loggedInUser = res?.user || res;
            if (loggedInUser?.role === "superadmin") {
              router.push(APP_ROUTES.ADMIN);
            } else if (loggedInUser?.role === "agent") {
              router.push(APP_ROUTES.AGENT);
            } else {
              router.push(APP_ROUTES.DASHBOARD);
            }
          }
        })
        .catch((err) => {
          setError(getErrorMessage(err, "Verification failed"));
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [verifyOtp, router]);

  const handleEmailCheckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await checkEmail(form.email);
      setLoginStep(res.method);
      if (res.message) {
        setSuccess(res.message);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Failed to verify email"));
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      let loggedInUser = null;
      if (loginStep === "password") {
        const res = await loginWithEmail({ email: form.email, password: form.password });
        loggedInUser = res.user;
      } else if (loginStep === "otp") {
        const res = await verifyOtp({ email: form.email, code: form.code });
        if ((res as any).message) {
          setError((res as any).message);
          setLoading(false);
          return;
        }
        loggedInUser = (res as any).user;
      }

      if (loggedInUser?.role === "superadmin") {
        router.push(APP_ROUTES.ADMIN);
      } else if (loggedInUser?.role === "agent") {
        router.push(APP_ROUTES.AGENT);
      } else {
        router.push(APP_ROUTES.DASHBOARD);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Authentication failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const clientTimezone =
        typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined;

      const res = await register({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        businessName: form.businessName,
        outletName: form.outletName || `${form.businessName} Main`,
        agentCode: form.agentCode || undefined,
        timezone: clientTimezone,
      });

      if ((res as any)?.message) {
        setSuccess("Account created successfully. A verification code has been sent to your email.");
        setMode("login");
        setLoginStep("otp");
      } else {
        const loggedInUser = (res as any).user;
        if (loggedInUser?.role === "superadmin") {
          router.push(APP_ROUTES.ADMIN);
        } else {
          router.push(APP_ROUTES.DASHBOARD);
        }
      }
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await forgotPassword(form.email);
      setSuccess("If an account exists, a reset code has been sent to your email.");
      setMode("reset");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send reset code"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    try {
      const res = await resetPassword({
        email: form.email,
        code: form.code,
        newPassword: form.password,
      });
      setSuccess(res.message);
      setMode("login");
      setLoginStep("email");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to reset password"));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!form.email) {
      setError("Please enter your email first");
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await sendOtp(form.email);
      setSuccess("Verification code sent to your email.");
    } catch (e) {
      setError(getErrorMessage(e, "Failed to send code"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-muted px-3 py-6 sm:px-6">
      <div className="w-full max-w-md">
        <Link href="/" className="mx-auto mb-6 flex min-h-11 w-fit items-center" aria-label="Mini Hisab home">
          <Image
            src="/logo-desktop.webp"
            alt="Mini Hisab"
            width={140}
            height={44}
            priority
            className="h-10 w-auto dark:hidden"
          />
          <Image
            src="/logo-desktop-dark.webp"
            alt="Mini Hisab"
            width={140}
            height={44}
            priority
            className="hidden h-10 w-auto dark:block"
          />
        </Link>
        <section className="rounded-xl border bg-card p-4 sm:p-7">
          {(mode === "login" || mode === "register") && (
            <div className="mb-6 flex gap-1 rounded-xl bg-muted p-1">
              {(["login", "register"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={mode === tab}
                  onClick={() => {
                    if (mode === tab) return;
                    setMode(tab);
                    setLoginStep("email");
                    setError(null);
                    setSuccess(null);
                  }}
                  className="min-h-11 flex-1 rounded-lg text-sm font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-xs"
                >
                  {tab === "login" ? "Sign in" : "Create store"}
                </button>
              ))}
            </div>
          )}
          <div className="mb-5">
            <h1 className="text-xl font-semibold tracking-tight">
              {mode === "login" &&
                (loginStep === "otp"
                  ? "Enter your code"
                  : loginStep === "password"
                    ? "Enter your password"
                    : "Sign in to your store")}
              {mode === "register" && "Set up your store"}
              {mode === "forgot" && "Reset your password"}
              {mode === "reset" && "Create a new password"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "login" &&
                loginStep === "email" &&
                "Use your email to continue with a password or a one-time code."}
              {mode === "login" && loginStep === "otp" && "Check your email for a six-digit code."}
              {mode === "register" && "Start your trial with your name, store name and email."}
              {mode === "forgot" && "We’ll send a reset code to your registered email."}
              {mode === "reset" && "Enter the code from your email and choose a new password."}
            </p>
          </div>

          {/* Alert Banners */}
          {success && (
            <div className="mb-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 flex items-start gap-2 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <p role="status" className="text-sm">
                {success}
              </p>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 flex items-start gap-2 text-red-700 dark:text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p role="alert" className="text-sm">
                {error}
              </p>
            </div>
          )}

          {/* Form Body */}
          <form
            onSubmit={
              mode === "register"
                ? handleRegisterSubmit
                : mode === "forgot"
                  ? handleForgotSubmit
                  : mode === "reset"
                    ? handleResetSubmit
                    : mode === "login" && loginStep === "email"
                      ? handleEmailCheckSubmit
                      : handleLoginSubmit
            }
            className="space-y-4"
          >
            {mode === "register" && (
              <div className="space-y-4">
                <label className="block text-sm font-medium">
                  Your name
                  <Input
                    className="mt-1.5 h-11"
                    autoComplete="name"
                    required
                    value={form.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Store name
                  <Input
                    className="mt-1.5 h-11"
                    autoComplete="organization"
                    required
                    value={form.businessName}
                    onChange={(e) => handleChange("businessName", e.target.value)}
                  />
                </label>
                <label className="block text-sm font-medium">
                  Email
                  <Input
                    type="email"
                    className="mt-1.5 h-11"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                  />
                </label>
                <details
                  className="text-sm"
                  open={Boolean(form.agentCode || form.phone || form.outletName) || undefined}
                >
                  <summary className="min-h-11 py-3 font-medium text-primary">
                    Outlet, phone and referral code (optional)
                  </summary>
                  <div className="space-y-4 pt-1">
                    <label className="block font-medium">
                      Outlet name
                      <Input
                        className="mt-1.5 h-11"
                        value={form.outletName}
                        onChange={(e) => handleChange("outletName", e.target.value)}
                      />
                    </label>
                    <label className="block font-medium">
                      Phone number
                      <Input
                        type="tel"
                        autoComplete="tel"
                        className="mt-1.5 h-11"
                        value={form.phone}
                        onChange={(e) => handleChange("phone", e.target.value)}
                      />
                    </label>
                    <label className="block font-medium">
                      Referral code
                      <Input
                        className="mt-1.5 h-11"
                        value={form.agentCode}
                        onChange={(e) => handleChange("agentCode", e.target.value)}
                      />
                    </label>
                  </div>
                </details>
              </div>
            )}

            {/* ── LOGIN: STEP 1 (EMAIL) ───────────────────────────── */}
            {mode === "login" && loginStep === "email" && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-foreground">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 absolute left-3 top-3.5 text-muted-foreground" />
                    <Input
                      required
                      type="email"
                      id="login-email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      placeholder="you@company.com"
                      className="h-11 pl-9 text-sm rounded-md"
                      autoFocus
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── LOGIN: STEP 2 (PASSWORD) ────────────────────────── */}
            {mode === "login" && loginStep === "password" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="font-semibold text-foreground truncate">{form.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginStep("email")}
                    className="min-h-11 text-xs text-primary hover:underline shrink-0 font-medium"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2">
                    <label htmlFor="login-password" className="block text-sm font-medium text-foreground">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          setLoading(true);
                          setError(null);
                          setSuccess(null);
                          try {
                            await sendOtp(form.email);
                            setSuccess("Verification code sent to your email.");
                            setLoginStep("otp");
                          } catch (e) {
                            setError(getErrorMessage(e, "Failed to send code"));
                          } finally {
                            setLoading(false);
                          }
                        }}
                        className="min-h-11 text-primary hover:underline font-medium"
                      >
                        Email a code
                      </button>
                      <span className="text-muted-foreground">•</span>
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="min-h-11 text-primary hover:underline font-medium"
                      >
                        Forgot password?
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <Lock className="h-4 w-4 absolute left-3 top-3.5 text-muted-foreground" />
                    <Input
                      required
                      type={showPassword ? "text" : "password"}
                      id="login-password"
                      autoComplete="current-password"
                      value={form.password}
                      onChange={(e) => handleChange("password", e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 pl-9 pr-10 text-sm rounded-md"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── LOGIN: STEP 2 (OTP CODE) ────────────────────────── */}
            {mode === "login" && loginStep === "otp" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="font-semibold text-foreground truncate">{form.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginStep("email")}
                    className="min-h-11 text-xs text-primary hover:underline shrink-0 font-medium"
                  >
                    Change
                  </button>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label htmlFor="login-code" className="block text-sm font-medium text-foreground">
                      6-Digit Code <span className="text-red-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={loading}
                      className="min-h-11 text-xs text-primary hover:underline font-medium"
                    >
                      Resend Code
                    </button>
                  </div>

                  <div className="flex justify-center py-1">
                    <InputOTP
                      maxLength={6}
                      id="login-code"
                      autoComplete="one-time-code"
                      value={form.code}
                      onChange={(value) => setForm((prev) => ({ ...prev, code: value }))}
                    >
                      <InputOTPGroup className="gap-1.5 sm:gap-2">
                        <InputOTPSlot
                          index={0}
                          className="w-8 min-[370px]:w-10 sm:w-11 h-12 text-base font-bold rounded-md"
                        />
                        <InputOTPSlot
                          index={1}
                          className="w-8 min-[370px]:w-10 sm:w-11 h-12 text-base font-bold rounded-md"
                        />
                        <InputOTPSlot
                          index={2}
                          className="w-8 min-[370px]:w-10 sm:w-11 h-12 text-base font-bold rounded-md"
                        />
                        <InputOTPSlot
                          index={3}
                          className="w-8 min-[370px]:w-10 sm:w-11 h-12 text-base font-bold rounded-md"
                        />
                        <InputOTPSlot
                          index={4}
                          className="w-8 min-[370px]:w-10 sm:w-11 h-12 text-base font-bold rounded-md"
                        />
                        <InputOTPSlot
                          index={5}
                          className="w-8 min-[370px]:w-10 sm:w-11 h-12 text-base font-bold rounded-md"
                        />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>
              </div>
            )}

            {/* ── FORGOT PASSWORD FORM ────────────────────────────── */}
            {mode === "forgot" && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-foreground">
                    Account Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 absolute left-3 top-3.5 text-muted-foreground" />
                    <Input
                      required
                      type="email"
                      id="login-email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      placeholder="you@company.com"
                      className="h-11 pl-9 text-sm rounded-md"
                      autoFocus
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── RESET PASSWORD FORM ─────────────────────────────── */}
            {mode === "reset" && (
              <div className="space-y-3.5">
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-foreground">
                    Account Email <span className="text-red-500">*</span>
                  </label>
                  <Input
                    required
                    type="email"
                    id="login-email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="you@company.com"
                    className="h-11 text-sm rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="login-code" className="mb-1.5 block text-sm font-medium text-foreground">
                    Reset Code from Email <span className="text-red-500">*</span>
                  </label>
                  <Input
                    required
                    id="login-code"
                    autoComplete="one-time-code"
                    value={form.code}
                    onChange={(e) => handleChange("code", e.target.value)}
                    placeholder="e.g. 123456"
                    className="h-11 text-sm rounded-md font-mono tracking-widest text-center"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-foreground">
                    New Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Input
                      required
                      type={showPassword ? "text" : "password"}
                      id="login-password"
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => handleChange("password", e.target.value)}
                      placeholder="At least 6 characters"
                      className="h-11 pr-10 text-sm rounded-md"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-confirmPassword"
                    className="mb-1.5 block text-sm font-medium text-foreground"
                  >
                    Confirm New Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Input
                      required
                      type={showConfirmPassword ? "text" : "password"}
                      id="login-confirmPassword"
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={(e) => handleChange("confirmPassword", e.target.value)}
                      placeholder="Re-enter your password"
                      className="h-11 pr-10 text-sm rounded-md"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                      aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 text-sm font-semibold rounded-md shadow-xs mt-2"
            >
              {loading
                ? "Processing..."
                : mode === "login" && loginStep === "email"
                  ? "Continue"
                  : mode === "login"
                    ? "Sign in"
                    : mode === "register"
                      ? "Create store"
                      : mode === "forgot"
                        ? "Send Reset Code"
                        : "Update Password"}
            </Button>

            {/* Back to sign in link */}
            {(mode === "forgot" || mode === "reset") && (
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setLoginStep("email");
                  setError(null);
                  setSuccess(null);
                }}
                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
            )}
          </form>
        </section>
        <Link
          href="/"
          className="mx-auto mt-3 flex min-h-11 w-fit items-center gap-2 text-sm text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" />
          Back to Mini Hisab
        </Link>
      </div>
    </main>
  );
}
