"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, User, X } from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";

const STATIC_SUBPAGE_LINKS = [
  { code: "01.", label: "CATALOG", href: "/catalog" },
  { code: "02.", label: "PACKAGES", href: "/packages" },
  { code: "03.", label: "OFFERS", href: "/offers" },
  { code: "04.", label: "PRICING", href: "/pricing" },
  { code: "05.", label: "POLICIES", href: "/policies" },
] as const;

export function SwissSubHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { authLoading, isAuthenticated, user, logout } = useRoleAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const accountHref = getUserPortalPath(user);

  const authNavItem =
    isAuthenticated && user
      ? { code: "06.", label: "ACCOUNT", href: accountHref }
      : { code: "06.", label: "LOGIN", href: "/login" };

  const navLinks = [...STATIC_SUBPAGE_LINKS, authNavItem];
  const shortFirstName = user?.name?.trim().split(/\s+/)[0] || "ACCOUNT";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#111111] bg-[#F9F9F8]">
      <div className="flex h-14 w-full items-stretch justify-between divide-x divide-[#111111]">
        {/* Cell 1: Brand */}
        <Link
          className="flex items-center gap-3 px-4 sm:px-6 whitespace-nowrap shrink-0 hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
          href="/"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center border border-[#111111] bg-white rounded-none"
          >
            <span className="h-2.5 w-2.5 bg-[#FF4D00] rounded-none" />
          </span>
          <span className="font-mono text-sm font-bold tracking-wider uppercase text-[#111111]">
            HIMNTS // DECOR
          </span>
        </Link>

        {/* Cell 2: Flat Navigation */}
        <nav
          aria-label="Primary site navigation"
          className="hidden xl:flex flex-1 items-stretch divide-x divide-[#D4D4D8]"
        >
          {navLinks.map((item) => {
            const active =
              pathname === item.href ||
              (item.href.startsWith("/u/") && pathname?.startsWith("/u/")) ||
              (item.href === "/packages" &&
                (pathname?.startsWith("/packages") ||
                  pathname?.startsWith("/package/")));
            return (
              <Link
                key={item.code}
                className={`flex items-center gap-1.5 px-5 font-mono text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00] ${
                  active
                    ? "bg-[#111111] text-white"
                    : "text-[#111111] hover:bg-white hover:text-[#FF4D00]"
                }`}
                href={item.href}
              >
                <span className={active ? "text-[#FF4D00]" : "text-zinc-500"}>
                  {item.code}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Cell 3: Live Hub Status */}
        <div className="hidden md:flex items-center gap-2.5 px-5 font-mono text-xs font-semibold uppercase tracking-wider text-[#111111] whitespace-nowrap shrink-0">
          <span
            aria-hidden="true"
            className="h-2 w-2 bg-[#FF4D00] animate-pulse rounded-none shrink-0"
          />
          <span>DELHI NCR • EXPRESS SLOTS OPEN</span>
        </div>

        {/* Cell 4: User Auth + Primary Action + Mobile Menu */}
        <div className="flex items-stretch shrink-0 divide-x divide-[#111111]">
          {!authLoading && isAuthenticated && user ? (
            <Link
              className={`inline-flex items-center gap-2 px-4 sm:px-5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00] ${
                pathname === accountHref
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
              }`}
              href={accountHref}
            >
              <User className="h-3.5 w-3.5 text-[#FF4D00] shrink-0" />
              <span className="max-w-[96px] truncate">{shortFirstName}</span>
            </Link>
          ) : (
            <Link
              className={`inline-flex items-center gap-2 px-4 sm:px-5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00] ${
                pathname === "/login"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
              }`}
              href="/login"
            >
              <User className="h-3.5 w-3.5 text-[#FF4D00] shrink-0" />
              <span>LOGIN</span>
            </Link>
          )}

          <Link
            className="hidden sm:inline-flex items-center justify-center rounded-none bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
            href="/packages"
          >
            BOOK SETUP →
          </Link>

          <button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="inline-flex xl:hidden items-center justify-center px-4 bg-[#F9F9F8] text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="xl:hidden border-t border-[#111111] bg-white divide-y divide-[#111111]">
          {navLinks.map((item) => (
            <Link
              key={item.code}
              className="flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
              href={item.href}
              onClick={() => setMenuOpen(false)}
            >
              <span className="text-[#FF4D00]">{item.code}</span>
              <span>{item.label}</span>
            </Link>
          ))}
          {isAuthenticated && user && (
            <button
              className="flex w-full items-center justify-between px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00] bg-[#F9F9F8] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              type="button"
              onClick={async () => {
                setMenuOpen(false);
                await logout();
                router.push("/login");
              }}
            >
              <span>SIGN OUT ({user.email})</span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </header>
  );
}
