"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  User,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";

function getSafeRedirectTarget(raw: string | null, fallbackPath = "/account"): string {
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return fallbackPath;
}

type LoginMode = "signin" | "register" | "forgot";
type ForgotStep = "request" | "verify";

function UserLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authLoading, isAuthenticated, user, loginWithRole, registerUser } =
    useRoleAuth();

  const initialModeParam = searchParams.get("mode");
  const initialMode: LoginMode =
    initialModeParam === "forgot"
      ? "forgot"
      : initialModeParam === "register"
        ? "register"
        : "signin";
  const initialResetSuccess =
    searchParams.get("reset") === "success"
      ? "Password updated successfully. Sign in below with your new password."
      : "";
  const redirectParam = searchParams.get("redirect");

  const [mode, setMode] = useState<LoginMode>(initialMode);
  const [forgotStep, setForgotStep] = useState<ForgotStep>("request");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Forgot-password Gmail SMTP recovery state
  const [resetOtp, setResetOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState(initialResetSuccess);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === "user") {
      router.replace(
        getSafeRedirectTarget(redirectParam, getUserPortalPath(user))
      );
    }
  }, [authLoading, isAuthenticated, user, router, redirectParam]);

  const switchMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    setError("");
    if (nextMode !== "signin") {
      setSuccessMessage("");
    }
    if (nextMode === "forgot") {
      setForgotStep("request");
    }
  };

  const requestForgotCode = async (targetEmail: string) => {
    setError("");
    setSuccessMessage("");

    const trimmedEmail = targetEmail.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid customer email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/role/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to send password reset email.");
        return;
      }
      setEmail(trimmedEmail);
      setForgotStep("verify");
      setResendCooldown(30);
      setSuccessMessage(
        data.message ||
          "If a customer account matches that email, a 6-digit verification code and reset link have been sent via Gmail."
      );
    } catch {
      setError("Network error while sending reset email. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "forgot") {
      if (forgotStep === "request") {
        await requestForgotCode(email);
        return;
      }

      const trimmedEmail = email.trim().toLowerCase();
      const cleanedOtp = resetOtp.replace(/\D/g, "");
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError("Please enter a valid customer email address.");
        return;
      }
      if (cleanedOtp.length !== 6) {
        setError("Enter the 6-digit verification code sent to your Gmail.");
        return;
      }
      if (newPassword.length < 8) {
        setError("New password must be at least 8 characters.");
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setError("New passwords do not match.");
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/role/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: trimmedEmail,
            otp: cleanedOtp,
            newPassword,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error || "Unable to verify code or update password.");
          return;
        }

        setResetOtp("");
        setNewPassword("");
        setConfirmNewPassword("");
        setPassword("");
        setMode("signin");
        setForgotStep("request");
        setSuccessMessage(
          data.message ||
            "Password updated successfully. Sign in with your new password."
        );
      } catch {
        setError("Network error while updating password. Please try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    if (mode === "register") {
      if (name.trim().length < 2) {
        setError("Full name is required (at least 2 characters).");
        return;
      }

      const phoneDigits = phone.replace(/\D/g, "");
      if (phoneDigits.length < 10 || phoneDigits.length > 15) {
        setError("A valid 10-digit mobile number is required for booking match.");
        return;
      }

      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      setSubmitting(true);
      const res = await registerUser({
        name: name.trim(),
        email: trimmedEmail,
        password,
        phone: phone.trim(),
      });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error || "Unable to create customer account.");
        return;
      }
      router.push(
        getSafeRedirectTarget(redirectParam, getUserPortalPath(res.user))
      );
      return;
    }

    setSubmitting(true);
    const res = await loginWithRole("user", trimmedEmail, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Invalid email or password.");
      return;
    }
    router.push(
      getSafeRedirectTarget(redirectParam, getUserPortalPath(res.user))
    );
  };

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left Architectural Specification Column */}
        <section className="lg:col-span-7 p-6 sm:p-10 lg:border-r border-[#111111] flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              {mode === "forgot"
                ? "[SYS.AUTH // CUSTOMER PASSWORD RECOVERY · GMAIL SMTP]"
                : "[SYS.AUTH // ROLE: USER · CUSTOMER PORTAL]"}
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              {mode === "forgot" ? (
                <>
                  RECOVER ACCESS.
                  <br />
                  RESET VIA GMAIL.
                </>
              ) : (
                <>
                  CUSTOMER ACCESS.
                  <br />
                  TRACK &amp; BOOK SLOTS.
                </>
              )}
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              {mode === "forgot"
                ? "Enter your registered Himnts customer email to receive a single-use 6-digit verification code and direct reset link via Gmail. Codes expire automatically after 15 minutes."
                : "Sign in with your Himnts customer account to inspect active celebration slots, live stylist dispatch status, promo codes, and book express 90-minute setups across Delhi NCR."}
            </p>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#111111] font-mono text-xs uppercase">
              <div className="p-4 space-y-1">
                <span className="text-zinc-500 block">ACTIVE ROLE SCOPE</span>
                <span className="font-bold text-[#111111]">
                  USER // CUSTOMER PORTAL
                </span>
              </div>
              <div className="p-4 space-y-1">
                <span className="text-zinc-500 block">
                  {mode === "forgot" ? "RECOVERY CHANNEL" : "SESSION SECURITY"}
                </span>
                <span className="font-bold text-[#111111] inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                  {mode === "forgot"
                    ? "GMAIL SMTP · 15 MIN TTL"
                    : "PROTECTED SESSION"}
                </span>
              </div>
            </div>

            <div className="border border-[#111111] bg-white p-4 flex flex-wrap items-center justify-between gap-3 font-mono text-xs uppercase">
              <span className="text-zinc-600">SWITCH ROLE GATEWAY:</span>
              <div className="flex items-center gap-4">
                <Link
                  className="font-bold text-[#111111] hover:text-[#FF4D00] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/wks/login"
                >
                  WORKER (/wks/login) →
                </Link>
                <Link
                  className="font-bold text-[#111111] hover:text-[#FF4D00] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/admin/login"
                >
                  ADMIN (/admin/login) →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Right Form Column */}
        <section className="lg:col-span-5 bg-white flex flex-col justify-between border-t lg:border-t-0 border-[#111111]">
          <div>
            <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-between">
              <span>
                {mode === "forgot"
                  ? "PASSWORD RECOVERY // GMAIL SMTP"
                  : "USER AUTHENTICATION // /LOGIN"}
              </span>
              <KeyRound className="h-3.5 w-3.5 text-[#FF4D00]" />
            </div>

            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 border-b border-[#111111] divide-x divide-[#111111]">
              <button
                className={`py-3.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  mode === "signin" || mode === "forgot"
                    ? "bg-[#FF4D00] text-white"
                    : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                }`}
                type="button"
                onClick={() => switchMode("signin")}
              >
                SIGN IN
              </button>
              <button
                className={`py-3.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  mode === "register"
                    ? "bg-[#FF4D00] text-white"
                    : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                }`}
                type="button"
                onClick={() => switchMode("register")}
              >
                CREATE ACCOUNT
              </button>
            </div>
          </div>

          <form className="p-6 sm:p-8 space-y-4 my-auto" onSubmit={handleSubmit}>
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <span>
                {mode === "register"
                  ? "CUSTOMER REGISTRATION"
                  : mode === "forgot"
                    ? forgotStep === "request"
                      ? "STEP 01 // REQUEST GMAIL CODE"
                      : "STEP 02 // VERIFY & SET PASSWORD"
                    : "CUSTOMER SIGN IN"}
              </span>
              <span className="text-[#FF4D00] font-bold">
                * ALL FIELDS REQUIRED
              </span>
            </div>

            {successMessage && (
              <div
                className="border border-[#111111] bg-[#F9F9F8] px-3.5 py-3 font-mono text-xs text-[#111111] flex items-start gap-2.5"
                role="status"
              >
                <CheckCircle2 className="h-4 w-4 text-[#FF4D00] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{successMessage}</span>
              </div>
            )}

            {/* FORGOT PASSWORD FLOW */}
            {mode === "forgot" ? (
              <>
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="forgot-email"
                  >
                    CUSTOMER EMAIL ADDRESS{" "}
                    <span className="text-[#FF4D00]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete="email"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="forgot-email"
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {forgotStep === "verify" && (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
                          htmlFor="forgot-otp"
                        >
                          6-DIGIT GMAIL CODE{" "}
                          <span className="text-[#FF4D00]">*</span>
                        </label>
                        <button
                          className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF4D00] hover:text-[#111111] disabled:text-zinc-400 cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1"
                          disabled={submitting || resendCooldown > 0}
                          type="button"
                          onClick={() => requestForgotCode(email)}
                        >
                          <RotateCcw className="h-3 w-3" />
                          {resendCooldown > 0
                            ? `RESEND IN ${resendCooldown}S`
                            : "RESEND CODE"}
                        </button>
                      </div>
                      <input
                        autoComplete="one-time-code"
                        className="h-12 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-4 text-center font-mono text-xl font-black tracking-[0.45em] text-[#111111] placeholder:text-zinc-400 placeholder:tracking-[0.25em] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="forgot-otp"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="000000"
                        required
                        type="text"
                        value={resetOtp}
                        onChange={(e) =>
                          setResetOtp(
                            e.target.value.replace(/\D/g, "").slice(0, 6)
                          )
                        }
                      />
                    </div>

                    <div>
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                        htmlFor="forgot-new-password"
                      >
                        NEW PASSWORD (MIN 8 CHARS){" "}
                        <span className="text-[#FF4D00]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                        <input
                          autoComplete="new-password"
                          className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-11 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                          id="forgot-new-password"
                          minLength={8}
                          placeholder="Create new password"
                          required
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <button
                          aria-label={
                            showNewPassword ? "Hide password" : "Show password"
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-[#111111] cursor-pointer"
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                        >
                          {showNewPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                        htmlFor="forgot-confirm-password"
                      >
                        CONFIRM NEW PASSWORD{" "}
                        <span className="text-[#FF4D00]">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                        <input
                          autoComplete="new-password"
                          className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                          id="forgot-confirm-password"
                          minLength={8}
                          placeholder="Re-enter new password"
                          required
                          type={showNewPassword ? "text" : "password"}
                          value={confirmNewPassword}
                          onChange={(e) =>
                            setConfirmNewPassword(e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </>
                )}

                {error && (
                  <p
                    className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2.5 font-mono text-xs font-bold text-[#FF4D00]"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  disabled={submitting}
                  type="submit"
                >
                  <span>
                    {submitting
                      ? forgotStep === "request"
                        ? "SENDING RESET EMAIL..."
                        : "UPDATING PASSWORD..."
                      : forgotStep === "request"
                        ? "SEND RESET CODE VIA GMAIL"
                        : "VERIFY CODE & RESET PASSWORD"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="pt-2 border-t border-[#111111]/20 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase">
                  <button
                    className="inline-flex items-center gap-1.5 font-bold text-[#111111] hover:text-[#FF4D00] cursor-pointer"
                    type="button"
                    onClick={() => switchMode("signin")}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    BACK TO SIGN IN
                  </button>
                  {forgotStep === "request" ? (
                    <button
                      className="font-bold text-zinc-600 hover:text-[#111111] underline underline-offset-4 cursor-pointer"
                      type="button"
                      onClick={() => {
                        setError("");
                        setForgotStep("verify");
                      }}
                    >
                      HAVE A 6-DIGIT CODE? →
                    </button>
                  ) : (
                    <Link
                      className="font-bold text-zinc-600 hover:text-[#111111] underline underline-offset-4"
                      href="/reset-password"
                    >
                      DEDICATED RESET PAGE →
                    </Link>
                  )}
                </div>
              </>
            ) : (
              /* SIGN IN & REGISTER FLOW */
              <>
                {mode === "register" && (
                  <div>
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                      htmlFor="user-name"
                    >
                      FULL NAME <span className="text-[#FF4D00]">*</span>
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        autoComplete="name"
                        className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="user-name"
                        minLength={2}
                        placeholder="Ananya Verma"
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="user-email"
                  >
                    EMAIL ADDRESS <span className="text-[#FF4D00]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete="email"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="user-email"
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                {mode === "register" && (
                  <div>
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                      htmlFor="user-phone"
                    >
                      MOBILE NUMBER (FOR BOOKING MATCH){" "}
                      <span className="text-[#FF4D00]">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        autoComplete="tel"
                        className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="user-phone"
                        inputMode="tel"
                        placeholder="+91 98112 44210"
                        required
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
                      htmlFor="user-password"
                    >
                      PASSWORD {mode === "register" ? "(MIN 8 CHARS) " : ""}
                      <span className="text-[#FF4D00]">*</span>
                    </label>
                    {mode === "signin" && (
                      <button
                        className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF4D00] hover:text-[#111111] underline underline-offset-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                        type="button"
                        onClick={() => switchMode("forgot")}
                      >
                        FORGOT PASSWORD?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete={
                        mode === "register"
                          ? "new-password"
                          : "current-password"
                      }
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-11 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="user-password"
                      minLength={mode === "register" ? 8 : undefined}
                      placeholder="Enter password"
                      required
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-[#111111] cursor-pointer"
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {mode === "register" && (
                  <div>
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                      htmlFor="user-confirm-password"
                    >
                      CONFIRM PASSWORD <span className="text-[#FF4D00]">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                      <input
                        autoComplete="new-password"
                        className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="user-confirm-password"
                        minLength={8}
                        placeholder="Re-enter password"
                        required
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <p
                    className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2.5 font-mono text-xs font-bold text-[#FF4D00]"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  disabled={submitting}
                  type="submit"
                >
                  <span>
                    {submitting
                      ? mode === "register"
                        ? "CREATING ACCOUNT..."
                        : "SIGNING IN..."
                      : mode === "register"
                        ? "CREATE USER ACCOUNT & ENTER"
                        : "SIGN IN TO CUSTOMER PORTAL"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </form>
        </section>
      </main>
    </div>
  );
}

export default function UserLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
          <SwissSubHeader />
          <div className="p-8 font-mono text-xs uppercase tracking-wider text-zinc-600">
            LOADING CUSTOMER ACCESS...
          </div>
        </div>
      }
    >
      <UserLoginContent />
    </Suspense>
  );
}

