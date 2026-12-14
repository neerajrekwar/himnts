"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerPortalShell } from "@/components/himnts/worker/WorkerPortalShell";

export default function WorkerResetPasswordPage() {
  const { authLoading, isAuthenticated, user, authFetch, updateSessionUser } =
    useRoleAuth();

  // Signed-in change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  // Signed-out recovery state (2-step)
  const [recoveryStep, setRecoveryStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [issuedTokenPreview, setIssuedTokenPreview] = useState("");
  const [issuedCrewName, setIssuedCrewName] = useState("");
  const [copied, setCopied] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleAuthenticatedChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch("/api/worker/reset-password", {
        method: "POST",
        body: JSON.stringify({
          action: "change",
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update worker password.");
        return;
      }
      if (user && data.token) {
        updateSessionUser(user, data.token);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(
        "PASSWORD UPDATED IN NEON DATABASE & ACTIVE SESSION ROTATED."
      );
    } catch {
      setError("Network error while updating password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/worker/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request",
          email: email.trim(),
          phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }
      setIssuedTokenPreview(data.resetToken || "");
      setResetToken(data.resetToken || "");
      setIssuedCrewName(data.crewName || "");
      setRecoveryStep(2);
    } catch {
      setError("Unable to reach authentication server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/worker/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          resetToken: resetToken.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not confirm password reset.");
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setResetToken("");
      setIssuedTokenPreview("");
      setRecoveryStep(3);
      setSuccess("WORKER PASSWORD RESET COMPLETE. YOU CAN NOW SIGN IN.");
    } catch {
      setError("Network error while resetting password.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-600">
        CHECKING WORKER SESSION...
      </div>
    );
  }

  // Authenticated mode: render inside WorkerPortalShell
  if (
    isAuthenticated &&
    user &&
    (user.role === "worker" || user.role === "admin")
  ) {
    return (
      <WorkerPortalShell
        subtitle="Update your field crew login password and immediately rotate your active authentication token."
        title="PASSWORD & ACCOUNT SECURITY"
      >
        {error && (
          <div
            className="border-b border-[#FF4D00] bg-[#FF4D00]/10 px-6 py-3 font-mono text-xs font-bold text-[#FF4D00]"
            role="alert"
          >
            {error}
          </div>
        )}
        {success && (
          <div className="border-b border-[#111111] bg-[#111111] px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase text-white">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#FF4D00]" />
              <span>{success}</span>
            </span>
            <button
              className="text-[#FF4D00] hover:underline cursor-pointer"
              type="button"
              onClick={() => setSuccess("")}
            >
              DISMISS [×]
            </button>
          </div>
        )}

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]">
            <section className="lg:col-span-7 bg-white">
              <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>CHANGE CREW PASSWORD</span>
                <KeyRound className="h-4 w-4 text-[#FF4D00]" />
              </div>

              <form
                className="p-6 space-y-5"
                onSubmit={handleAuthenticatedChange}
              >
                <div className="space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="cur-pass"
                  >
                    CURRENT PASSWORD *
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      autoComplete="current-password"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-11 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="cur-pass"
                      required
                      type={showPasswords ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                    <button
                      aria-label={
                        showPasswords ? "Hide passwords" : "Show passwords"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-[#111111] cursor-pointer"
                      type="button"
                      onClick={() => setShowPasswords((v) => !v)}
                    >
                      {showPasswords ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="new-pass"
                    >
                      NEW PASSWORD (MIN 8 CHARS) *
                    </label>
                    <input
                      autoComplete="new-password"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="new-pass"
                      minLength={8}
                      required
                      type={showPasswords ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="confirm-pass"
                    >
                      CONFIRM NEW PASSWORD *
                    </label>
                    <input
                      autoComplete="new-password"
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="confirm-pass"
                      minLength={8}
                      required
                      type={showPasswords ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                  disabled={submitting}
                  type="submit"
                >
                  <span>
                    {submitting
                      ? "UPDATING PASSWORD..."
                      : "UPDATE WORKER PASSWORD"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </section>

            <aside className="lg:col-span-5 bg-[#F9F9F8] divide-y divide-[#111111]">
              <div className="bg-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>SECURITY PROTOCOL</span>
                <ShieldCheck className="h-4 w-4 text-[#FF4D00]" />
              </div>
              <div className="p-5 space-y-3 font-mono text-xs text-zinc-700">
                <p>
                  <strong className="text-[#111111] block uppercase">
                    ACCOUNT EMAIL
                  </strong>
                  {user.email}
                </p>
                <p>
                  <strong className="text-[#111111] block uppercase">
                    RECOVERY PHONE ON FILE
                  </strong>
                  {user.phone || "Add mobile number in /wks/profile"}
                </p>
                <p>
                  <strong className="text-[#111111] block uppercase">
                    CREDENTIAL STORAGE
                  </strong>
                  Salted scrypt hash persisted in Neon PostgreSQL with automatic
                  session token rotation on password change.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </WorkerPortalShell>
    );
  }

  // Signed-out mode: standalone Swiss Architectural Gate for 2-step worker recovery
  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F9F9F8] text-[#111111] selection:bg-[#FF4D00] selection:text-white">
      <header className="w-full border-b border-[#111111] bg-white">
        <div className="flex items-stretch justify-between divide-x divide-[#111111]">
          <Link
            className="flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
            href="/wks/login"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>BACK TO WORKER SIGN IN</span>
          </Link>
          <div className="flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-zinc-600">
            <HardHat className="h-3.5 w-3.5 text-[#FF4D00]" />
            <span>HIMNTS WORKER RECOVERY</span>
          </div>
        </div>
      </header>

      <main className="mx-auto my-10 w-full max-w-lg px-4">
        <div className="border-2 border-[#111111] bg-white">
          <div className="bg-[#111111] text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center bg-[#FF4D00] text-white shrink-0">
                <KeyRound className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF4D00]">
                  STEP 0{recoveryStep} OF 03 · FIELD CREW RECOVERY
                </p>
                <h1 className="text-lg font-black uppercase tracking-tight">
                  RESET WORKER PASSWORD
                </h1>
              </div>
            </div>
          </div>

          {error && (
            <div
              className="border-b border-[#FF4D00] bg-[#FF4D00]/10 px-6 py-3 font-mono text-xs font-bold text-[#FF4D00]"
              role="alert"
            >
              {error}
            </div>
          )}

          {recoveryStep === 1 && (
            <form className="p-6 space-y-5" onSubmit={handleRequestRecovery}>
              <p className="font-mono text-xs text-zinc-600 leading-relaxed">
                Verify your registered worker email and crew mobile number to
                generate a single-use 15-minute password reset key.
              </p>

              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                  htmlFor="rec-email"
                >
                  WORKER EMAIL *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="rec-email"
                    placeholder="worker@himnts.in"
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
                  htmlFor="rec-phone"
                >
                  REGISTERED 10-DIGIT MOBILE NUMBER *
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="rec-phone"
                    placeholder="+91 98100 11223"
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <button
                className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                disabled={submitting}
                type="submit"
              >
                <span>
                  {submitting
                    ? "VERIFYING CREW IDENTITY..."
                    : "VERIFY & ISSUE RESET KEY"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {recoveryStep === 2 && (
            <form className="p-6 space-y-5" onSubmit={handleConfirmRecovery}>
              <div className="border border-[#111111] bg-[#F9F9F8] p-4 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                  <span className="text-[#FF4D00]">
                    VERIFIED CREW: {issuedCrewName}
                  </span>
                  <button
                    className="inline-flex items-center gap-1 text-[#111111] hover:text-[#FF4D00] cursor-pointer"
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(issuedTokenPreview);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    }}
                  >
                    <Copy className="h-3 w-3" />
                    <span>{copied ? "COPIED" : "COPY KEY"}</span>
                  </button>
                </div>
                <p className="font-mono text-[11px] break-all bg-white border border-[#111111] p-2.5 text-[#111111]">
                  {issuedTokenPreview}
                </p>
                <p className="font-mono text-[10px] text-zinc-600">
                  Single-use signed reset key expires in 15 minutes.
                </p>
              </div>

              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                  htmlFor="rec-token"
                >
                  RESET VERIFICATION KEY *
                </label>
                <input
                  className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="rec-token"
                  required
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="rec-new-pass"
                  >
                    NEW PASSWORD *
                  </label>
                  <input
                    autoComplete="new-password"
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="rec-new-pass"
                    minLength={8}
                    required
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                    htmlFor="rec-confirm-pass"
                  >
                    CONFIRM PASSWORD *
                  </label>
                  <input
                    autoComplete="new-password"
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="rec-confirm-pass"
                    minLength={8}
                    required
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <button
                className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                disabled={submitting}
                type="submit"
              >
                <span>
                  {submitting ? "SAVING NEW PASSWORD..." : "SET NEW PASSWORD"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {recoveryStep === 3 && (
            <div className="p-6 space-y-5">
              <div className="border border-[#111111] bg-[#F9F9F8] p-5 space-y-2">
                <CheckCircle2 className="h-6 w-6 text-[#FF4D00]" />
                <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                  {success}
                </p>
              </div>
              <Link
                className="flex h-12 w-full items-center justify-between bg-[#111111] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors"
                href="/wks/login"
              >
                <span>PROCEED TO WORKER SIGN IN</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-[#111111] bg-white px-6 py-3 text-center font-mono text-[11px] uppercase tracking-wider text-zinc-600">
        HIMNTS FIELD STYLING CREWS · SECURE PASSWORD RECOVERY
      </footer>
    </div>
  );
}
