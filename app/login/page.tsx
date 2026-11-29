"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";

function getSafeRedirectTarget(fallbackPath = "/account"): string {
  if (typeof window === "undefined") return fallbackPath;
  const raw = new URLSearchParams(window.location.search).get("redirect") || "";
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return fallbackPath;
}

export default function UserLoginPage() {
  const router = useRouter();
  const { authLoading, isAuthenticated, user, loginWithRole, registerUser } =
    useRoleAuth();

  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === "user") {
      router.replace(getSafeRedirectTarget(getUserPortalPath(user)));
    }
  }, [authLoading, isAuthenticated, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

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
      router.push(getSafeRedirectTarget(getUserPortalPath(res.user)));
      return;
    }

    setSubmitting(true);
    const res = await loginWithRole("user", trimmedEmail, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Invalid email or password.");
      return;
    }
    router.push(getSafeRedirectTarget(getUserPortalPath(res.user)));
  };

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left Architectural Specification Column */}
        <section className="lg:col-span-7 p-6 sm:p-10 lg:border-r border-[#111111] flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.AUTH // ROLE: USER · CUSTOMER PORTAL]
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              CUSTOMER ACCESS.
              <br />
              TRACK &amp; BOOK SLOTS.
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Sign in with your Himnts customer account to inspect active
              celebration slots, live stylist dispatch status, promo codes, and
              book express 90-minute setups across Delhi NCR.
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
                <span className="text-zinc-500 block">SESSION SECURITY</span>
                <span className="font-bold text-[#111111] inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                  PROTECTED SESSION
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
              <span>USER AUTHENTICATION // /LOGIN</span>
              <KeyRound className="h-3.5 w-3.5 text-[#FF4D00]" />
            </div>

            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 border-b border-[#111111] divide-x divide-[#111111]">
              <button
                className={`py-3.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  mode === "signin"
                    ? "bg-[#FF4D00] text-white"
                    : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                }`}
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError("");
                }}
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
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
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
                  : "CUSTOMER SIGN IN"}
              </span>
              <span className="text-[#FF4D00] font-bold">
                * ALL FIELDS REQUIRED
              </span>
            </div>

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
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                htmlFor="user-password"
              >
                PASSWORD {mode === "register" ? "(MIN 8 CHARS) " : ""}
                <span className="text-[#FF4D00]">*</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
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
                  aria-label={showPassword ? "Hide password" : "Show password"}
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
          </form>
        </section>
      </main>
    </div>
  );
}
