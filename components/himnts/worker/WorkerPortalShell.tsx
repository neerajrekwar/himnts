"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowUpRight,
  CalendarClock,
  ClipboardList,
  HardHat,
  KeyRound,
  LifeBuoy,
  LogOut,
  Sparkles,
  UserSquare2,
  Wallet,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";

function slugifyCrew(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

interface WorkerPortalShellProps {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function WorkerPortalShell({
  title,
  subtitle,
  headerAction,
  children,
}: WorkerPortalShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { authLoading, isAuthenticated, user, logout } = useRoleAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      router.replace("/wks/login");
      return;
    }
    if (user.role !== "worker" && user.role !== "admin") {
      router.replace("/wks/login");
    }
  }, [authLoading, isAuthenticated, user, router]);

  const workerSlug = useMemo(() => {
    if (!user) return "";
    return (
      slugifyCrew(user.crewName || "") ||
      slugifyCrew(user.name || "") ||
      slugifyCrew(user.id)
    );
  }, [user]);

  if (
    authLoading ||
    !isAuthenticated ||
    !user ||
    (user.role !== "worker" && user.role !== "admin")
  ) {
    return (
      <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-600">
        {authLoading
          ? "VERIFYING CREW SESSION..."
          : "REDIRECTING TO /WKS/LOGIN..."}
      </div>
    );
  }

  const navTabs = [
    {
      code: "01",
      label: "DISPATCH",
      href: "/wks",
      icon: ClipboardList,
      exact: true,
    },
    {
      code: "02",
      label: "SERVICES",
      href: "/wks/services",
      icon: Sparkles,
      exact: false,
    },
    {
      code: "03",
      label: "PAYOUTS",
      href: "/wks/payouts",
      icon: Wallet,
      exact: false,
    },
    {
      code: "04",
      label: "SCHEDULE",
      href: "/wks/schedule",
      icon: CalendarClock,
      exact: false,
    },
    {
      code: "05",
      label: "PROFILE",
      href: "/wks/profile",
      icon: UserSquare2,
      exact: false,
    },
    {
      code: "06",
      label: "RESET PASS",
      href: "/wks/reset-password",
      icon: KeyRound,
      exact: false,
    },
    {
      code: "07",
      label: "SUPPORT",
      href: "/wks/support",
      icon: LifeBuoy,
      exact: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col selection:bg-[#FF4D00] selection:text-white">
      {/* Top Structural Swiss Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#111111] bg-white">
        <div className="flex h-14 items-stretch justify-between divide-x divide-[#111111]">
          <Link
            className="flex items-center gap-3 px-4 sm:px-6 whitespace-nowrap shrink-0 hover:bg-[#F9F9F8] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="/wks"
          >
            <span className="flex h-7 w-7 items-center justify-center bg-[#FF4D00] text-white shrink-0">
              <HardHat className="h-4 w-4" />
            </span>
            <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider">
              HIMNTS WORKER HUB
            </span>
          </Link>

          <div className="hidden lg:flex flex-1 items-center justify-between px-5 font-mono text-xs uppercase tracking-wider min-w-0">
            <span className="text-zinc-600 truncate">
              CREW:{" "}
              <strong className="text-[#111111]">
                {user.crewName || user.name}
              </strong>
            </span>
            <span className="text-zinc-500 truncate ml-4">{user.email}</span>
          </div>

          <div className="flex items-stretch divide-x divide-[#111111] shrink-0">
            {workerSlug && (
              <Link
                className="flex items-center gap-1.5 px-4 font-mono text-xs font-bold uppercase tracking-wider bg-[#F9F9F8] text-[#111111] hover:bg-[#FF4D00] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href={`/workers/${workerSlug}`}
              >
                <span className="hidden sm:inline">PUBLIC PAGE</span>
                <span className="sm:hidden">PUBLIC</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              className="hidden md:flex items-center px-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/"
            >
              STOREFRONT
            </Link>
            <button
              className="flex items-center gap-2 bg-[#111111] text-white px-4 sm:px-5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF4D00] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              type="button"
              onClick={async () => {
                await logout();
                router.push("/wks/login");
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">SIGN OUT</span>
            </button>
          </div>
        </div>

        {/* Sub-Navigation Tab Matrix */}
        <nav
          aria-label="Worker workspace navigation"
          className="border-t border-[#111111] bg-[#F9F9F8] flex items-stretch overflow-x-auto divide-x divide-[#111111]"
        >
          {navTabs.map((tab) => {
            const active = tab.exact
              ? pathname === tab.href
              : Boolean(pathname?.startsWith(tab.href));
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                className={`flex items-center gap-2 px-4 sm:px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                  active
                    ? "bg-[#111111] text-white"
                    : "bg-[#F9F9F8] text-[#111111] hover:bg-white hover:text-[#FF4D00]"
                }`}
                href={tab.href}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? "text-[#FF4D00]" : "text-zinc-500"
                  }`}
                />
                <span className={active ? "text-[#FF4D00]" : "text-zinc-400"}>
                  {tab.code}.
                </span>
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      {/* Page Title Strip */}
      <section className="border-b border-[#111111] bg-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111111]">
            {title}
          </h1>
          {subtitle && (
            <p className="font-mono text-xs text-zinc-600">{subtitle}</p>
          )}
        </div>
        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </section>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#111111] bg-white px-6 py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-wider text-zinc-600">
        <span>HIMNTS FIELD STYLING OPERATIONS · DELHI NCR</span>
        <div className="flex items-center gap-4">
          <Link className="hover:text-[#FF4D00]" href="/wks/payouts">
            PAYOUTS
          </Link>
          <Link className="hover:text-[#FF4D00]" href="/wks/reset-password">
            SECURITY
          </Link>
          <Link className="hover:text-[#FF4D00]" href="/wks/support">
            OPS SUPPORT
          </Link>
        </div>
      </footer>
    </div>
  );
}
