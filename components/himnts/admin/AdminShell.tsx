"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck2,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";

import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface NavItem {
  code: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: "Core" | "Operations";
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { code: "01", label: "Overview", href: "/admin/adm", icon: LayoutDashboard, section: "Core" },
  { code: "02", label: "Packages", href: "/admin/adm/packages", icon: Package, section: "Core" },
  { code: "03", label: "Categories", href: "/admin/adm/categories", icon: FolderTree, section: "Core" },
  { code: "04", label: "Blog Postings", href: "/admin/adm/blogs", icon: FileText, section: "Core" },
  { code: "05", label: "Coupons", href: "/admin/adm/coupons", icon: Tag, section: "Core" },
  { code: "06", label: "Bookings", href: "/admin/adm/bookings", icon: CalendarCheck2, section: "Operations" },
  { code: "07", label: "Service Areas", href: "/admin/adm/service-areas", icon: MapPin, section: "Operations" },
  { code: "08", label: "Add-Ons & Props", href: "/admin/adm/addons", icon: Sparkles, section: "Operations" },
  { code: "09", label: "Reviews", href: "/admin/adm/reviews", icon: MessageSquare, section: "Operations" },
  { code: "10", label: "Site Settings", href: "/admin/adm/settings", icon: Settings, section: "Operations" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, statusLoading, email, logout } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!statusLoading && !isAuthenticated) {
      router.replace("/admin/login");
    }
  }, [statusLoading, isAuthenticated, router]);

  const currentNav =
    ADMIN_NAV_ITEMS.find((item) =>
      item.href === "/admin/adm"
        ? pathname === "/admin/adm"
        : pathname?.startsWith(item.href)
    ) ?? ADMIN_NAV_ITEMS[0];

  if (statusLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F9F9F8] px-4 text-[#111111]">
        <div className="w-full max-w-sm border border-[#111111] bg-white">
          <div className="bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>HIMNTS // ADMIN GATE</span>
            <ShieldCheck className="h-4 w-4 text-[#FF4D00]" />
          </div>
          <div className="p-6 text-center space-y-4">
            <div>
              <p className="text-lg font-black uppercase tracking-tight text-[#111111]">
                {statusLoading
                  ? "CHECKING ADMIN SESSION"
                  : "ADMIN SIGN-IN REQUIRED"}
              </p>
              <p className="mt-1 font-mono text-xs uppercase text-zinc-600">
                {statusLoading
                  ? "VERIFYING WORKSPACE AUTHORIZATION..."
                  : "REDIRECTING TO HIMNTS ADMIN PORTAL LOGIN."}
              </p>
            </div>
            {!statusLoading && (
              <Link
                className="inline-flex h-11 w-full items-center justify-center bg-[#FF4D00] font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/admin/login"
              >
                GO TO ADMIN LOGIN →
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleSignOut = async () => {
    await logout();
    router.replace("/admin/login");
  };

  const renderNavGroup = (section: "Core" | "Operations") => {
    const items = ADMIN_NAV_ITEMS.filter((item) => item.section === section);
    return (
      <div>
        <p className="border-b border-[#111111] bg-[#F9F9F8] px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          {section === "Core"
            ? "[01 // CONTENT & CATALOG]"
            : "[02 // OPERATIONS & CONFIG]"}
        </p>
        <div className="divide-y divide-[#D4D4D8] border-b border-[#111111]">
          {items.map((item) => {
            const active =
              item.href === "/admin/adm"
                ? pathname === "/admin/adm"
                : Boolean(pathname?.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                className={`flex h-11 items-center justify-between gap-3 px-4 font-mono text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                  active
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                }`}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? "text-[#FF4D00]" : "text-zinc-500"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span
                  className={`text-[10px] tabular-nums ${
                    active ? "text-[#FF4D00]" : "text-zinc-400"
                  }`}
                >
                  {item.code}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#F9F9F8] text-[#111111] selection:bg-[#FF4D00] selection:text-white">
      {/* Desktop Fixed Swiss Architectural Rail (256px) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#111111] bg-white">
        <div className="flex h-14 items-center gap-2.5 border-b border-[#111111] bg-[#111111] px-4 text-white">
          <Link
            className="flex items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="/admin/adm"
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center bg-white text-[#111111]"
            >
              <span className="h-2.5 w-2.5 bg-[#FF4D00]" />
            </span>
            <span className="font-sans text-sm font-black uppercase tracking-tight">
              HIMNTS // ADM
            </span>
          </Link>
        </div>

        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto">
          {renderNavGroup("Core")}
          {renderNavGroup("Operations")}
        </nav>

        <div className="border-t border-[#111111] bg-[#F9F9F8] p-4 space-y-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              ACTIVE OPERATOR
            </p>
            <p className="font-mono text-xs font-bold text-[#111111] truncate">
              {email || "admin@himnts.in"}
            </p>
          </div>
          <button
            className="flex h-10 w-full items-center justify-center gap-2 border border-[#111111] bg-white font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            type="button"
            onClick={() => void handleSignOut()}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>SIGN OUT</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Rail */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r-2 border-[#111111] bg-white">
            <div className="flex h-14 items-center justify-between border-b border-[#111111] bg-[#111111] px-4 text-white">
              <span className="font-sans text-sm font-black uppercase tracking-tight">
                HIMNTS // ADM
              </span>
              <button
                aria-label="Close navigation drawer"
                className="inline-flex h-8 w-8 items-center justify-center border border-zinc-700 text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] cursor-pointer"
                type="button"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto">
              {renderNavGroup("Core")}
              {renderNavGroup("Operations")}
            </nav>
            <div className="border-t border-[#111111] p-4 bg-[#F9F9F8]">
              <button
                className="flex h-10 w-full items-center justify-center gap-2 border border-[#111111] bg-white font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                type="button"
                onClick={() => void handleSignOut()}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>SIGN OUT</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Architectural Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-stretch justify-between border-b border-[#111111] bg-white divide-x divide-[#111111]">
          <div className="flex items-center gap-3 px-4 sm:px-6 min-w-0 flex-1">
            <button
              aria-label="Open admin navigation"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center border border-[#111111] bg-[#F9F9F8] text-[#111111] shrink-0 cursor-pointer"
              type="button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav
              aria-label="Admin breadcrumb"
              className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider min-w-0"
            >
              <Link
                className="text-zinc-500 hover:text-[#FF4D00] whitespace-nowrap"
                href="/admin/adm"
              >
                HIMNTS ADM
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              <span className="font-bold text-[#111111] truncate">
                {currentNav.code}. {currentNav.label}
              </span>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-2 px-4 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] bg-[#F9F9F8] shrink-0">
            <span className="h-2 w-2 bg-[#FF4D00] animate-pulse" />
            <span>LIVE CMS SYNC</span>
          </div>

          <Link
            className="flex items-center gap-2 bg-[#111111] px-4 sm:px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="/"
          >
            <span>STOREFRONT</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
