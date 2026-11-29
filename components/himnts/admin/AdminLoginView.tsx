"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Terminal,
} from "lucide-react";

import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

export function AdminLoginView() {
  const router = useRouter();
  const {
    isAuthenticated,
    statusLoading,
    needsSetup,
    suggestedEmail,
    login,
    setupFirstAdmin,
  } = useAdminAuth();

  const [emailInput, setEmailInput] = useState<string | null>(null);
  const email = emailInput ?? suggestedEmail;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/admin/adm");
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your admin email address.");
      return;
    }

    if (needsSetup) {
      if (password.length < 8) {
        setError("Choose a password with at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      const result = await setupFirstAdmin(email.trim(), password);
      setSubmitting(false);
      if (!result.ok) {
        setError(result.error || "Unable to complete first-run setup.");
        return;
      }
      router.push("/admin/adm");
      return;
    }

    if (!password) {
      setError("Please enter your admin password.");
      return;
    }

    setSubmitting(true);
    const result = await login(email.trim(), password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error || "Invalid credentials.");
      return;
    }
    router.push("/admin/adm");
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F9F9F8] text-[#111111] selection:bg-[#FF4D00] selection:text-white">
      {/* Top Bordered Utility Bar */}
      <header className="w-full border-b border-[#111111] bg-white">
        <div className="flex items-stretch justify-between divide-x divide-[#111111]">
          <Link
            className="flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="/"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>STOREFRONT</span>
          </Link>
          <div className="flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-zinc-600">
            <span className="h-2 w-2 bg-[#FF4D00]" />
            <span>HIMNTS {"//"} ADMIN PORTAL</span>
          </div>
        </div>
      </header>

      {/* Main Centered Architectural Gate Card */}
      <main className="mx-auto my-10 w-full max-w-md px-4">
        <div className="border-2 border-[#111111] bg-white">
          {/* Header Band */}
          <div className="bg-[#111111] text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center bg-white shrink-0"
              >
                <span className="h-3 w-3 bg-[#FF4D00]" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF4D00]">
                  {needsSetup ? "FIRST-RUN ADMIN SETUP" : "RESTRICTED ACCESS"}
                </p>
                <h1 className="text-lg font-black uppercase tracking-tight">
                  {needsSetup ? "CLAIM HIMNTS ADMIN" : "ADMIN SIGN IN"}
                </h1>
              </div>
            </div>
          </div>

          {statusLoading ? (
            <div className="p-10 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
              VERIFYING ADMIN CONFIGURATION...
            </div>
          ) : (
            <form className="p-6 space-y-5" onSubmit={handleSubmit}>
              {needsSetup && (
                <div className="border border-[#111111] bg-[#F9F9F8] p-3.5 space-y-2 text-xs leading-relaxed text-[#111111]">
                  <p className="font-mono font-bold uppercase text-[#FF4D00] flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5" />
                    <span>FIRST-RUN ADMIN CLAIM OR TERMINAL SEED</span>
                  </p>
                  <p className="text-zinc-700">
                    Create your first admin account below (stored as a salted
                    scrypt hash — no env password needed), or seed via terminal:
                  </p>
                  <code className="block border border-[#111111] bg-white p-2 font-mono text-[11px] text-[#111111] break-all">
                    npm run admin:cli -- account create --role admin --email
                    admin@himnts.in --password YourPassword123
                  </code>
                </div>
              )}

              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                  htmlFor="admin-email"
                >
                  ADMIN EMAIL
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    autoComplete="email"
                    className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="admin-email"
                    placeholder="admin@himnts.in"
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmailInput(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                  htmlFor="admin-password"
                >
                  {needsSetup
                    ? "CREATE ADMIN PASSWORD (MIN 8 CHARS)"
                    : "PASSWORD"}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    autoComplete={needsSetup ? "new-password" : "current-password"}
                    className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-11 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="admin-password"
                    placeholder={
                      needsSetup ? "Enter a strong password" : "Enter password"
                    }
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

              {needsSetup && (
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="admin-confirm-password"
                  >
                    CONFIRM PASSWORD
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete="new-password"
                      className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="admin-confirm-password"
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
                className="flex h-12 w-full items-center justify-between bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                disabled={submitting}
                type="submit"
              >
                <span>
                  {submitting
                    ? needsSetup
                      ? "SECURING WORKSPACE..."
                      : "SIGNING IN..."
                    : needsSetup
                      ? "CREATE ADMIN ACCOUNT & ENTER"
                      : "SIGN IN TO DASHBOARD"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="border-t border-[#111111] pt-4 flex items-center justify-between font-mono text-[11px] uppercase">
                <Link
                  className="font-bold text-zinc-600 hover:text-[#FF4D00] underline underline-offset-4"
                  href="/login"
                >
                  USER (/login)
                </Link>
                <Link
                  className="font-bold text-zinc-600 hover:text-[#FF4D00] underline underline-offset-4"
                  href="/wks/login"
                >
                  WORKER (/wks/login)
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>

      <footer className="border-t border-[#111111] bg-white px-6 py-3 text-center font-mono text-[11px] uppercase tracking-wider text-zinc-600">
        HIMNTS CELEBRATIONS MANAGEMENT CONSOLE {"//"} ROLE-BASED BEARER SESSIONS
      </footer>
    </div>
  );
}
