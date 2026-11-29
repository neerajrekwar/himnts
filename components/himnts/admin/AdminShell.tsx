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
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from "lucide-react";

import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  section: "Core" | "Operations";
}

const ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "/admin/adm", icon: LayoutDashboard, section: "Core" },
  { label: "Packages", href: "/admin/adm/packages", icon: Package, section: "Core" },
  { label: "Categories", href: "/admin/adm/categories", icon: FolderTree, section: "Core" },
  { label: "Blog Postings", href: "/admin/adm/blogs", icon: FileText, section: "Core" },
  { label: "Coupons", href: "/admin/adm/coupons", icon: Tag, section: "Core" },
  { label: "Bookings", href: "/admin/adm/bookings", icon: CalendarCheck2, section: "Operations" },
  { label: "Service Areas", href: "/admin/adm/service-areas", icon: MapPin, section: "Operations" },
  { label: "Add-Ons & Props", href: "/admin/adm/addons", icon: Sparkles, section: "Operations" },
  { label: "Site Settings", href: "/admin/adm/settings", icon: Settings, section: "Operations" },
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
      <div className="flex min-h-screen items-center justify-center bg-[#272838] px-4 text-[#F9F8F8]">
        <div className="w-full max-w-sm rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 text-center space-y-4">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-[#7E7F9A]/30 bg-[#272838]">
            <ShieldCheck className="h-5 w-5 text-[#F3DE8A]" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-[#F9F8F8]">
              {statusLoading ? "Checking Admin Session" : "Admin Sign-In Required"}
            </p>
            <p className="mt-1 text-xs text-[#B5B6CA]">
              {statusLoading
                ? "Verifying workspace authorization..."
                : "Redirecting to Himnts Admin Portal login."}
            </p>
          </div>
          {!statusLoading && (
            <Link
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#EB9486] text-sm font-semibold text-[#272838] hover:bg-[#F2A79B]"
              href="/admin/login"
            >
              Go to Admin Login
            </Link>
          )}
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
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold tracking-wider text-[#A3A4BA] uppercase">
          {section === "Core" ? "Website Content & Catalog" : "Operations & Config"}
        </p>
        {items.map((item) => {
          const active =
            item.href === "/admin/adm"
              ? pathname === "/admin/adm"
              : Boolean(pathname?.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              className={`flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? "bg-[#EB9486]/15 text-[#F9F8F8] border border-[#EB9486]/35"
                  : "text-[#DFDFE8] border border-transparent hover:bg-[#323347] hover:text-[#F9F8F8]"
              }`}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#F3DE8A]" : "text-[#B5B6CA]"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-[#272838] text-[#F9F8F8]">
      {/* Desktop Fixed Sidebar (256px) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#7E7F9A]/30 bg-[#1F202E]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#7E7F9A]/30 px-5">
          <Link className="flex items-center gap-2.5 whitespace-nowrap" href="/admin/adm">
            <span
              aria-hidden="true"
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#323347]"
            >
              <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] border-2 border-[#F3DE8A]" />
              <span className="absolute h-1.5 w-1.5 rounded-full bg-[#EB9486]" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-[#F9F8F8]">
              Himnts Admin
            </span>
          </Link>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        >
          {renderNavGroup("Core")}
          {renderNavGroup("Operations")}
        </nav>

        <div className="border-t border-[#7E7F9A]/30 p-3.5 space-y-2.5">
          <div className="px-2">
            <p className="text-[11px] text-[#A3A4BA]">Signed in as</p>
            <p className="text-xs font-medium text-[#F9F8F8] truncate">
              {email || "admin@himnts.in"}
            </p>
          </div>
          <button
            className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] text-xs font-medium text-[#DFDFE8] transition-colors hover:border-[#EB9486]/50 hover:text-[#F9F8F8] cursor-pointer"
            type="button"
            onClick={() => void handleSignOut()}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[#7E7F9A]/30 bg-[#1F202E]">
            <div className="flex h-16 items-center justify-between border-b border-[#7E7F9A]/30 px-5">
              <span className="font-display text-lg font-semibold text-[#F9F8F8]">
                Himnts Admin
              </span>
              <button
                aria-label="Close navigation drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8]"
                type="button"
                onClick={() => setSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
              {renderNavGroup("Core")}
              {renderNavGroup("Operations")}
            </nav>
            <div className="border-t border-[#7E7F9A]/30 p-4">
              <button
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] text-xs font-semibold text-[#F9F8F8]"
                type="button"
                onClick={() => void handleSignOut()}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb Left + Storefront Action Right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#7E7F9A]/30 bg-[#272838]/92 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              aria-label="Open admin navigation"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] shrink-0"
              type="button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav
              aria-label="Admin breadcrumb"
              className="flex items-center gap-1.5 text-sm min-w-0"
            >
              <Link
                className="text-[#B5B6CA] hover:text-[#F9F8F8] whitespace-nowrap"
                href="/admin/adm"
              >
                Himnts Admin
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#7E7F9A] shrink-0" />
              <span className="font-semibold text-[#F9F8F8] truncate">
                {currentNav.label}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#7E7F9A]/30 bg-[#323347] px-3 text-xs font-medium text-[#DFDFE8] transition-colors hover:border-[#F3DE8A]/60 hover:text-[#F9F8F8] whitespace-nowrap"
              href="/"
            >
              <span>View Storefront</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#F3DE8A]" />
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
