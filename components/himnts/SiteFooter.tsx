"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";

const NCR_PINCODES = [
  { zone: "DWARKA HUB", codes: "110075 · 110077 · 110078" },
  { zone: "SOUTH DELHI", codes: "110016 · 110019 · 110048" },
  { zone: "GURUGRAM DLF", codes: "122001 · 122002 · 122009" },
  { zone: "NOIDA EXPRESS", codes: "201301 · 201304 · 201309" },
  { zone: "WEST DELHI", codes: "110015 · 110027 · 110058" },
] as const;

export function SiteFooter() {
  const pathname = usePathname();

  if (
    pathname === "/" ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/wks")
  ) {
    return null;
  }

  return (
    <footer
      aria-label="Site footer"
      className="mt-auto bg-[#111111] text-white border-t border-[#111111] pb-16 md:pb-0"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800 border-b border-zinc-800">
        {/* Col 1: Brand Manifesto */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <Link
              className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/"
            >
              <span
                aria-hidden="true"
                className="flex h-5 w-5 items-center justify-center border border-white bg-[#111111] rounded-none"
              >
                <span className="h-2 w-2 bg-[#FF4D00] rounded-none" />
              </span>
              <span className="font-mono text-sm font-bold uppercase tracking-wider">
                HIMNTS // DECOR
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-zinc-300">
              Architectural event styling and balloon installations engineered
              for punctuality, zero wall damage, and fixed upfront pricing
              across Delhi NCR.
            </p>
          </div>
          <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            STUDIO: PLOT 14, SECTOR 12 DWARKA, NEW DELHI 110075
          </div>
        </div>

        {/* Col 2: Explore & Essential Pages */}
        <div className="p-6 sm:p-8 space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            EXPLORE // STUDIO
          </h2>
          <ul className="space-y-3 font-mono text-xs uppercase tracking-wider">
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/about"
              >
                <span>ABOUT HIMNTS</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/service-areas"
              >
                <span>NCR SERVICE AREAS</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/journal"
              >
                <span>DECOR JOURNAL</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/faq"
              >
                <span>FREQUENT QUESTIONS</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/track"
              >
                <span>TRACK ORDER ID</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/contact"
              >
                <span>CONTACT &amp; QUOTES</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
          </ul>
          <div className="pt-2 border-t border-zinc-800 space-y-1 font-mono text-[11px] text-zinc-400">
            {NCR_PINCODES.slice(0, 3).map((hub) => (
              <div key={hub.zone} className="flex justify-between gap-2">
                <span className="text-zinc-300">{hub.zone}</span>
                <span>{hub.codes.split(" · ")[0]}+</span>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: Policies, Legal & Portals */}
        <div className="p-6 sm:p-8 space-y-4">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            POLICIES, LEGAL &amp; PORTALS
          </h2>
          <ul className="space-y-3 font-mono text-xs uppercase tracking-wider">
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/policies"
              >
                <span>GUARANTEES &amp; SLAS</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/privacy"
              >
                <span>PRIVACY POLICY</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/terms"
              >
                <span>TERMS &amp; REFUNDS</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-300 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/login"
              >
                <span>USER LOGIN</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-400 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/wks/login"
              >
                <span>WORKER DISPATCH</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex items-center justify-between w-full text-zinc-400 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/admin/login"
              >
                <span>ADMIN CONSOLE</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </li>
          </ul>
        </div>

        {/* Col 4: Direct WhatsApp Dispatch */}
        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              DIRECT DISPATCH DESK
            </h2>
            <p className="font-mono text-sm font-bold text-white tabular-nums">
              +91 98100 00000
            </p>
            <p className="font-mono text-xs text-zinc-400 uppercase">
              OPERATIONAL DAILY · 08:00 – 23:00 IST
            </p>
          </div>

          <div className="space-y-2.5">
            <a
              className="flex w-full items-center justify-between rounded-none bg-[#FF4D00] px-4 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="https://wa.me/919810000000?text=Hi%20Himnts%20Dispatch!%20I%20would%20like%20to%20book%20a%20setup."
              rel="noopener noreferrer"
              target="_blank"
            >
              <span>WHATSAPP DISPATCH</span>
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              className="flex w-full items-center justify-between rounded-none border border-zinc-700 bg-transparent px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-white hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/#catalog-matrix"
            >
              <span>BROWSE ALL SETUPS</span>
              <span>[→]</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
        <span>© {new Date().getFullYear()} HIMNTS CELEBRATIONS PVT. LTD.</span>
        <span>UPI · CARDS · ₹499 ADVANCE LOCK · ZERO HIDDEN FEES</span>
      </div>
    </footer>
  );
}
