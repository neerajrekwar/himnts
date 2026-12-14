"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";

function UserResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get("token") || "").trim();

  const [tokenState, setTokenState] = useState<{
    checked: boolean;
    valid: boolean;
    maskedEmail: string;
    error: string;
  }>(() => ({
    checked: !token,
    valid: false,
    maskedEmail: "",
    error: "",
  }));

  // Manual code mode state (when visiting /reset-password without ?token=)
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/auth/role/reset-password?token=${encodeURIComponent(token)}`,
          { cache: "no-store" }
        );
        const data = (await res.json()) as {
          valid?: boolean;
          maskedEmail?: string;
          error?: string;
        };
        if (cancelled) return;
        if (res.ok && data.valid) {
          setTokenState({
            checked: true,
            valid: true,
            maskedEmail: data.maskedEmail || "",
            error: "",
          });
        } else {
          setTokenState({
            checked: true,
            valid: false,
            maskedEmail: "",
            error:
              data.error ||
              "This password reset link is invalid or has expired.",
          });
        }
      } catch {
        if (!cancelled) {
          setTokenState({
            checked: true,
            valid: false,
            maskedEmail: "",
            error: "Unable to verify this reset link right now.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const payload: Record<string, string> = { newPassword };
    if (token && tokenState.valid) {
      payload.token = token;
    } else {
      const trimmedEmail = email.trim().toLowerCase();
      const cleanedOtp = otp.replace(/\D/g, "");
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setError("Please enter a valid customer email address.");
        return;
      }
      if (cleanedOtp.length !== 6) {
        setError("Please enter the 6-digit verification code from your Gmail.");
        return;
      }
      payload.email = trimmedEmail;
      payload.otp = cleanedOtp;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/role/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to update password.");
        return;
      }
      setCompleted(true);
    } catch {
      setError("Network error while resetting password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        <section className="lg:col-span-7 p-6 sm:p-10 lg:border-r border-[#111111] flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.AUTH // ROLE: USER · PASSWORD RESET]
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              SET NEW
              <br />
              CUSTOMER PASSWORD.
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Confirm your Gmail recovery link or 6-digit verification code to
              rotate your customer portal credentials securely. Reset links are
              single-use and expire automatically after 15 minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#111111] font-mono text-xs uppercase">
            <div className="p-4 space-y-1">
              <span className="text-zinc-500 block">ACCOUNT SCOPE</span>
              <span className="font-bold text-[#111111]">
                CUSTOMER (ROLE: USER)
              </span>
            </div>
            <div className="p-4 space-y-1">
              <span className="text-zinc-500 block">CREDENTIAL PROTECTION</span>
              <span className="font-bold text-[#111111] inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                SINGLE-USE TOKEN · SCRYPT
              </span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white flex flex-col justify-between border-t lg:border-t-0 border-[#111111]">
          <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>PASSWORD RESET // /RESET-PASSWORD</span>
            <KeyRound className="h-3.5 w-3.5 text-[#FF4D00]" />
          </div>

          <div className="p-6 sm:p-8 my-auto">
            {!tokenState.checked ? (
              <div className="border border-[#111111] bg-[#F9F9F8] p-6 font-mono text-xs uppercase tracking-wider text-zinc-600">
                VERIFYING RESET LINK...
              </div>
            ) : completed ? (
              <div className="space-y-6">
                <div className="border border-[#111111] bg-[#F9F9F8] p-5 space-y-3">
                  <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                    <CheckCircle2 className="h-4 w-4" />
                    PASSWORD UPDATED
                  </div>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    Your Himnts customer password has been reset. You can now
                    sign in to view bookings, promo codes, and saved details.
                  </p>
                </div>

                <button
                  className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => router.push("/login?reset=success")}
                >
                  <span>CONTINUE TO CUSTOMER SIGN IN</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : token && !tokenState.valid ? (
              <div className="space-y-5">
                <div className="border border-[#FF4D00] bg-[#FF4D00]/10 p-5 space-y-2.5">
                  <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                    <AlertTriangle className="h-4 w-4" />
                    LINK EXPIRED OR INVALID
                  </div>
                  <p className="font-mono text-xs text-[#111111] leading-relaxed">
                    {tokenState.error ||
                      "This password reset link is no longer valid. Request a fresh reset email from the sign-in screen."}
                  </p>
                </div>

                <Link
                  className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
                  href="/login?mode=forgot"
                >
                  <span>REQUEST NEW RESET EMAIL</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>

                <Link
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#111111] hover:text-[#FF4D00]"
                  href="/login"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  BACK TO /LOGIN
                </Link>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit}>
                {token && tokenState.valid ? (
                  <div className="border border-[#111111] bg-[#F9F9F8] px-4 py-3 font-mono text-xs flex items-center justify-between">
                    <span className="text-zinc-500 uppercase">
                      VERIFIED ACCOUNT
                    </span>
                    <span className="font-bold text-[#111111]">
                      {tokenState.maskedEmail}
                    </span>
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                        htmlFor="reset-email"
                      >
                        CUSTOMER EMAIL ADDRESS{" "}
                        <span className="text-[#FF4D00]">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                        <input
                          autoComplete="email"
                          className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                          id="reset-email"
                          placeholder="you@example.com"
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                        htmlFor="reset-otp"
                      >
                        6-DIGIT GMAIL CODE{" "}
                        <span className="text-[#FF4D00]">*</span>
                      </label>
                      <input
                        autoComplete="one-time-code"
                        className="h-12 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-4 text-center font-mono text-xl font-black tracking-[0.45em] text-[#111111] placeholder:text-zinc-400 placeholder:tracking-[0.25em] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="reset-otp"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="000000"
                        required
                        type="text"
                        value={otp}
                        onChange={(e) =>
                          setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="reset-new-password"
                  >
                    NEW PASSWORD (MIN 8 CHARS){" "}
                    <span className="text-[#FF4D00]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete="new-password"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-11 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="reset-new-password"
                      minLength={8}
                      placeholder="Create new password"
                      required
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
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

                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="reset-confirm-password"
                  >
                    CONFIRM NEW PASSWORD{" "}
                    <span className="text-[#FF4D00]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete="new-password"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="reset-confirm-password"
                      minLength={8}
                      placeholder="Re-enter new password"
                      required
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>

                {error && (
                  <p
                    className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2.5 font-mono text-xs font-bold text-[#FF4D00]"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
                  disabled={submitting}
                  type="submit"
                >
                  <span>
                    {submitting
                      ? "UPDATING PASSWORD..."
                      : "CONFIRM & UPDATE PASSWORD"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="pt-2 border-t border-[#111111]/20 flex items-center justify-between font-mono text-[11px] uppercase">
                  <Link
                    className="inline-flex items-center gap-1.5 font-bold text-[#111111] hover:text-[#FF4D00]"
                    href="/login"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    BACK TO SIGN IN
                  </Link>
                  <Link
                    className="font-bold text-zinc-600 hover:text-[#111111] underline underline-offset-4"
                    href="/login?mode=forgot"
                  >
                    NEED A NEW CODE? →
                  </Link>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function UserResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
          <SwissSubHeader />
          <div className="p-8 font-mono text-xs uppercase tracking-wider text-zinc-600">
            LOADING PASSWORD RESET...
          </div>
        </div>
      }
    >
      <UserResetPasswordContent />
    </Suspense>
  );
}
