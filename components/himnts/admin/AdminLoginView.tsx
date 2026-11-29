"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

export function AdminLoginView() {
  const router = useRouter();
  const {
    isAuthenticated,
    statusLoading,
    needsSetup,
    envConfigured,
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
    <div className="flex min-h-screen flex-col justify-between bg-[#272838] px-4 py-8 text-[#F9F8F8]">
      {/* Top Link Back to Storefront */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B5B6CA] transition-colors hover:text-[#F9F8F8]"
          href="/"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Himnts Storefront</span>
        </Link>
        <span className="text-xs text-[#A3A4BA]">Admin Console</span>
      </div>

      {/* Main Centered Login / First-Run Claim Card */}
      <div className="mx-auto my-8 w-full max-w-md rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 sm:p-8 shadow-2xl">
        {/* Brand Header */}
        <div className="flex items-center gap-3 pb-6 border-b border-[#7E7F9A]/30">
          <span
            aria-hidden="true"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#7E7F9A]/30 bg-[#272838] shrink-0"
          >
            <span className="h-4 w-4 rotate-45 rounded-[3px] border-2 border-[#F3DE8A]" />
            <span className="absolute h-1.5 w-1.5 rounded-full bg-[#EB9486]" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#F3DE8A]">
              {needsSetup ? "First-Run Admin Setup" : "Restricted Access"}
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F9F8F8]">
              {needsSetup ? "Claim Himnts Admin" : "Sign In to Himnts Admin"}
            </h1>
          </div>
        </div>

        {statusLoading ? (
          <div className="py-12 text-center text-sm text-[#B5B6CA]">
            Verifying admin configuration...
          </div>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {needsSetup && (
              <div className="rounded-xl border border-[#F3DE8A]/30 bg-[#F3DE8A]/10 p-3.5 text-xs leading-relaxed text-[#F3DE8A]">
                <p className="font-semibold text-[#F9F8F8]">
                  One-time workspace setup
                </p>
                <p className="mt-1 text-[#DFDFE8]">
                  Create your administrator password below to lock this portal.
                  Your password is hashed server-side using scrypt and can be
                  overridden anytime via{" "}
                  <code className="font-mono text-[#F3DE8A]">ADMIN_PASSCODE</code>{" "}
                  in environment secrets.
                </p>
              </div>
            )}

            {envConfigured && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Protected by server-side environment credentials.
                </span>
              </div>
            )}

            <div>
              <label
                className="block text-xs font-medium text-[#DFDFE8] mb-1.5"
                htmlFor="admin-email"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B5B6CA]" />
                <input
                  autoComplete="email"
                  className="h-11 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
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
                className="block text-xs font-medium text-[#DFDFE8] mb-1.5"
                htmlFor="admin-password"
              >
                {needsSetup ? "Create Admin Password (min 8 chars)" : "Password"}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B5B6CA]" />
                <input
                  autoComplete={needsSetup ? "new-password" : "current-password"}
                  className="h-11 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] pl-10 pr-11 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
                  id="admin-password"
                  placeholder={needsSetup ? "Enter a strong password" : "Enter admin password"}
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#B5B6CA] hover:text-[#F9F8F8] cursor-pointer"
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
                  className="block text-xs font-medium text-[#DFDFE8] mb-1.5"
                  htmlFor="admin-confirm-password"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B5B6CA]" />
                  <input
                    autoComplete="new-password"
                    className="h-11 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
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
                className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-3.5 py-2.5 text-xs text-[#F5B7AD]"
                role="alert"
              >
                {error}
              </p>
            )}

            <Button
              className="mt-2 h-11 w-full rounded-xl bg-[#EB9486] text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] transition-colors flex items-center justify-center gap-2"
              isDisabled={submitting}
              type="submit"
            >
              <span>
                {submitting
                  ? needsSetup
                    ? "Securing Workspace..."
                    : "Signing In..."
                  : needsSetup
                    ? "Create Admin Account & Enter"
                    : "Sign In to Dashboard"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}
      </div>

      <p className="text-center text-xs text-[#A3A4BA]">
        Himnts Celebrations Management Console · Server-verified Bearer sessions
      </p>
    </div>
  );
}
