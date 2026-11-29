"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Check,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";

const CELEBRATION_LINKS = [
  { label: "Rose Gold Sequin Arch", href: "/packages/rose-gold-sequin-arch" },
  { label: "Candlelight & Rose Suite", href: "/packages/candlelight-canopy-suite" },
  { label: "Welcome Baby Pastel", href: "/packages/pastel-cloud-welcome-baby" },
  { label: "Haldi & Festive Ring", href: "/packages/marigold-brass-haldi-ring" },
  { label: "Custom Neon Studio", href: "/packages/golden-hour-neon-studio" },
  { label: "Explore All Setups", href: "/#packages" },
] as const;

const SERVICE_AREA_LINKS = [
  { label: "Dwarka (Sectors 1–23)", pincodes: "110075–110078", href: "/policies#service-areas" },
  { label: "South Delhi & Greater Kailash", pincodes: "110016–110048", href: "/policies#service-areas" },
  { label: "Gurugram (DLF & Golf Course Rd)", pincodes: "122001–122018", href: "/policies#service-areas" },
  { label: "Noida & Greater Noida West", pincodes: "201301–201318", href: "/policies#service-areas" },
  { label: "West Delhi (Janakpuri & Punjabi Bagh)", pincodes: "110026–110058", href: "/policies#service-areas" },
  { label: "Faridabad & Indirapuram", pincodes: "121001–201014", href: "/policies#service-areas" },
] as const;

const POLICY_LINKS = [
  { label: "Cancellation & Refund Policy", href: "/policies#cancellation" },
  { label: "6-Hour Free Rescheduling", href: "/policies#cancellation" },
  { label: "Wall-Safe Adhesive Guarantee", href: "/policies#wall-safety" },
  { label: "Rented Props & Next-Day Pickup", href: "/policies#prop-rentals" },
  { label: "100% On-Time Arrival Guarantee", href: "/policies#on-time-guarantee" },
  { label: "Privacy Policy", href: "/policies#privacy" },
  { label: "Terms of Service", href: "/policies#terms" },
] as const;

export function SiteFooter() {
  const pathname = usePathname();
  const [pincode, setPincode] = useState("");
  const [checkedPincode, setCheckedPincode] = useState<string | null>(null);

  if (pathname === "/" || pathname?.startsWith("/admin")) {
    return null;
  }

  const handlePincodeCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pincode.replace(/\D/g, "");
    if (cleaned.length === 6) {
      setCheckedPincode(cleaned);
    }
  };

  const isExpressMetro =
    checkedPincode !== null && /^(11|12|20)/.test(checkedPincode);

  return (
    <footer
      aria-label="Site footer"
      className="mt-auto border-t border-[#7E7F9A]/30 bg-[#272838] text-[#F9F8F8] pb-24 lg:pb-12"
    >
      {/* Top Brand + Quick Pincode Serviceability Bar */}
      <div className="border-b border-[#7E7F9A]/30">
        <div className="mx-auto flex max-w-7xl flex-col lg:flex-row lg:items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 py-10">
          <div className="max-w-xl space-y-3">
            <Link
              className="group inline-flex items-center gap-2.5 whitespace-nowrap rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A]"
              href="/"
            >
              <span
                aria-hidden="true"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#323347] transition-transform duration-200 group-hover:scale-105"
              >
                <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] border-2 border-[#F3DE8A]" />
                <span className="absolute h-1.5 w-1.5 rounded-full bg-[#EB9486]" />
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight text-[#F9F8F8]">
                Himnts
              </span>
            </Link>

            <p className="text-sm leading-relaxed text-[#B5B6CA]">
              Elevated balloon arches, romantic candlelight room styling, and
              custom neon backdrops delivered and installed across Delhi NCR in
              90 minutes—with zero wall damage.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#DFDFE8] tabular-nums">
              <span className="font-medium text-[#F3DE8A]">
                4.9★ Rated (1,240+ Setups)
              </span>
              <span aria-hidden="true" className="text-[#7E7F9A]">
                ·
              </span>
              <span>Wall-Safe 3M Adhesive Guarantee</span>
              <span aria-hidden="true" className="text-[#7E7F9A]">
                ·
              </span>
              <span>90-Min Same-Day Dispatch</span>
            </div>
          </div>

          {/* Instant Service Area Pincode Checker */}
          <div className="w-full max-w-md rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#F9F8F8]">
              Check Same-Day Setup Availability
            </p>
            <p className="mt-0.5 text-xs text-[#B5B6CA]">
              Enter your 6-digit Delhi NCR pincode to verify decorator coverage.
            </p>
            <form
              className="mt-3 flex items-center gap-2"
              onSubmit={handlePincodeCheck}
            >
              <div className="relative flex-1">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F3DE8A]" />
                <input
                  aria-label="Enter 6-digit pincode to check service area"
                  className="h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] pl-9 pr-3 font-mono text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="e.g., 110075"
                  type="text"
                  value={pincode}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                    setPincode(digits);
                    if (digits.length < 6) {
                      setCheckedPincode(null);
                    }
                  }}
                />
              </div>
              <button
                className="h-10 rounded-xl bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] transition-colors hover:bg-[#F2A79B] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                disabled={pincode.length !== 6}
                type="submit"
              >
                Check Area
              </button>
            </form>

            {checkedPincode && (
              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isExpressMetro
                      ? `${checkedPincode}: 90-Min Express Same-Day Available`
                      : `${checkedPincode}: Next-Day Scheduled Setup Available`}
                  </span>
                </span>
                <Link
                  className="font-medium text-[#F3DE8A] hover:underline whitespace-nowrap shrink-0"
                  href="/packages/rose-gold-sequin-arch"
                >
                  Book →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Comprehensive Directory Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Popular Setups & Occasions */}
          <div className="lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-[#F3DE8A] uppercase">
              Celebrations
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#DFDFE8]">
              {CELEBRATION_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    className="transition-colors hover:text-[#F9F8F8] hover:underline underline-offset-4 decoration-[#F3DE8A]"
                    href={item.href}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Service Areas */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-[#F3DE8A] uppercase">
              Service Areas
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#DFDFE8]">
              {SERVICE_AREA_LINKS.map((area) => (
                <li key={area.label}>
                  <Link
                    className="group flex items-baseline justify-between gap-2 transition-colors hover:text-[#F9F8F8]"
                    href={area.href}
                  >
                    <span className="group-hover:underline underline-offset-4 decoration-[#F3DE8A]">
                      {area.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#A3A4BA] tabular-nums shrink-0">
                      {area.pincodes}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3DE8A] hover:underline underline-offset-4"
              href="/policies#service-areas"
            >
              <span>View full NCR coverage map</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Column 3: Policies & Guarantees */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-[#F3DE8A] uppercase">
              Policies &amp; Guarantees
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#DFDFE8]">
              {POLICY_LINKS.map((policy) => (
                <li key={policy.label}>
                  <Link
                    className="transition-colors hover:text-[#F9F8F8] hover:underline underline-offset-4 decoration-[#F3DE8A]"
                    href={policy.href}
                  >
                    {policy.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Direct Contact & Styling Desk */}
          <div className="lg:col-span-4">
            <h2 className="text-xs font-semibold tracking-wider text-[#F3DE8A] uppercase">
              Contact &amp; Styling Desk
            </h2>

            <div className="mt-4 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 space-y-4">
              <div className="space-y-3 text-sm">
                <a
                  className="flex items-center gap-3 text-[#F9F8F8] transition-colors hover:text-[#F3DE8A] tabular-nums"
                  href="tel:+919810000000"
                >
                  <Phone className="h-4 w-4 text-[#F3DE8A] shrink-0" />
                  <span className="font-medium">+91 98100 00000</span>
                </a>

                <a
                  className="flex items-center gap-3 text-[#DFDFE8] transition-colors hover:text-[#F9F8F8]"
                  href="mailto:concierge@himnts.in"
                >
                  <Mail className="h-4 w-4 text-[#F3DE8A] shrink-0" />
                  <span>concierge@himnts.in</span>
                </a>

                <div className="flex items-start gap-3 text-[#B5B6CA]">
                  <MapPin className="h-4 w-4 text-[#F3DE8A] shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    Plot 14, Sector 12 Styling Studio, Dwarka, New Delhi 110075
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[#B5B6CA]">
                  <Clock className="h-4 w-4 text-[#F3DE8A] shrink-0" />
                  <span>Open daily · 8:00 AM to 11:00 PM IST</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <a
                  className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] transition-colors hover:bg-[#F2A79B] whitespace-nowrap"
                  href="https://wa.me/919810000000?text=Hi%20Himnts!%20I%20would%20like%20help%20planning%20a%20celebration%20setup."
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp Concierge</span>
                </a>
                <Link
                  className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#F9F8F8] transition-colors hover:border-[#F3DE8A]/60 hover:text-[#F3DE8A] whitespace-nowrap"
                  href="/packages/rose-gold-sequin-arch"
                >
                  <span>Customize Setup</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Payment Assurance Strip */}
      <div className="border-t border-[#7E7F9A]/30">
        <div className="mx-auto flex max-w-7xl flex-col md:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 pt-6 text-xs text-[#B5B6CA]">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1.5">
            <p className="text-[#DFDFE8]">
              © {new Date().getFullYear()} Himnts Celebrations Pvt. Ltd. All
              rights reserved.
            </p>
            <span aria-hidden="true" className="hidden sm:inline text-[#7E7F9A]">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#B5B6CA]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              UPI · Cards · Pay After Setup
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5">
            <Link
              className="transition-colors hover:text-[#F9F8F8]"
              href="/policies#privacy"
            >
              Privacy Policy
            </Link>
            <Link
              className="transition-colors hover:text-[#F9F8F8]"
              href="/policies#terms"
            >
              Terms of Service
            </Link>
            <Link
              className="transition-colors hover:text-[#F9F8F8]"
              href="/policies#cancellation"
            >
              Refunds
            </Link>
            <Link
              className="transition-colors hover:text-[#F9F8F8]"
              href="/policies#service-areas"
            >
              Service Areas
            </Link>
            <Link
              className="transition-colors hover:text-[#F3DE8A]"
              href="/admin/login"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
