"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  HardHat,
  Lock,
  Mail,
  Terminal,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";

export default function WorkerLoginPage() {
  const router = useRouter();
  const { isAuthenticated, user, loginWithRole } = useRoleAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [hasWorkers, setHasWorkers] = useState<boolean | null>(null);

  useEffect(() => {
    if (isAuthenticated && user?.role === "worker") {
      router.replace("/wks");
    }
  }, [isAuthenticated, user, router]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/role/status?role=worker", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setHasWorkers(Boolean(data.hasAccounts));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your worker email and password.");
      return;
    }

    setSubmitting(true);
    const res = await loginWithRole("worker", email.trim(), password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || "Invalid worker credentials.");
      return;
    }
    router.push("/wks");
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
            <span>HIMNTS {"//"} WORKER DISPATCH</span>
          </div>
        </div>
      </header>

      {/* Main Centered Architectural Gate */}
      <main className="mx-auto my-10 w-full max-w-md px-4">
        <div className="border-2 border-[#111111] bg-white">
          <div className="bg-[#111111] text-white px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center bg-[#FF4D00] text-white shrink-0"
              >
                <HardHat className="h-4 w-4" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF4D00]">
                  ROLE: WORKER {"//"} FIELD CREW
                </p>
                <h1 className="text-lg font-black uppercase tracking-tight">
                  WORKER SIGN IN
                </h1>
              </div>
            </div>
          </div>

          <form className="p-6 space-y-5" onSubmit={handleSubmit}>
            {hasWorkers === false && (
              <div className="border border-[#111111] bg-[#F9F9F8] p-3.5 space-y-2 text-xs">
                <p className="font-mono font-bold uppercase text-[#FF4D00] flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5" />
                  <span>NO WORKER ACCOUNTS SEEDED YET</span>
                </p>
                <p className="text-zinc-700 leading-relaxed">
                  Seed a field crew account directly from your terminal:
                </p>
                <code className="block border border-[#111111] bg-white p-2 font-mono text-[11px] text-[#111111] break-all">
                  npm run admin:cli -- account create --role worker --email
                  worker@himnts.in --password YourPassword123 --crew
                  &quot;Vikram &amp; Team A&quot;
                </code>
              </div>
            )}

            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                htmlFor="worker-email"
              >
                WORKER EMAIL
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  autoComplete="email"
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="worker-email"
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
                htmlFor="worker-password"
              >
                CREW PASSWORD
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  autoComplete="current-password"
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-11 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="worker-password"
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
                  ? "VERIFYING CREW ACCESS..."
                  : "SIGN IN TO DISPATCH BOARD"}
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
                href="/admin/login"
              >
                ADMIN (/admin/login)
              </Link>
            </div>
          </form>
        </div>
      </main>

      <footer className="border-t border-[#111111] bg-white px-6 py-3 text-center font-mono text-[11px] uppercase tracking-wider text-zinc-600">
        HIMNTS FIELD STYLING CREWS {"//"} ROLE-RESTRICTED DISPATCH ACCESS
      </footer>
    </div>
  );
}
