"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const SUBPAGE_LINKS = [
  { code: "01.", label: "CATALOG", href: "/#catalog-matrix" },
  { code: "02.", label: "PACKAGES", href: "/packages/rose-gold-sequin-arch" },
  { code: "03.", label: "OFFERS", href: "/offers" },
  { code: "04.", label: "PRICING", href: "/pricing" },
  { code: "05.", label: "POLICIES", href: "/policies" },
  { code: "06.", label: "LOGIN", href: "/login" },
] as const;

export function SwissSubHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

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
          {SUBPAGE_LINKS.map((item) => {
            const active =
              item.href !== "/#catalog-matrix" &&
              (pathname === item.href ||
                (item.href.startsWith("/packages") &&
                  pathname?.startsWith("/packages")));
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

        {/* Cell 4: Primary Action + Mobile Menu */}
        <div className="flex items-stretch shrink-0 divide-x divide-[#111111]">
          <Link
            className="hidden sm:inline-flex items-center justify-center rounded-none bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
            href="/packages/rose-gold-sequin-arch"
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
          {SUBPAGE_LINKS.map((item) => (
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
        </div>
      )}
    </header>
  );
}
