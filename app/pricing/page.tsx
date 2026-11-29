import Link from "next/link";
import { ArrowRight, Check, Clock, ShieldCheck } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { formatINR, SWISS_CATALOG } from "@/data/himnts-catalog";

export const metadata = {
  title: "Transparent Pricing Matrix | HIMNTS // DECOR",
  description:
    "Fixed all-inclusive event decoration tiers and itemized SKU pricing across Delhi NCR with zero hidden charges.",
};

const PRICING_TIERS = [
  {
    code: "TIER.01",
    name: "ESSENTIAL EXPRESS",
    priceRange: "₹1,499 – ₹2,199",
    setupTime: "45–60 MIN",
    idealFor: "Bedrooms, Compact Living Rooms & Midnight Surprises",
    features: [
      "100–150 Metallic / Pastel Latex Balloons",
      "Foil Banner or Warm LED Fairy Curtain",
      "100% Wall-Safe Glue Dots & Masking Tape",
      "1 Verified Himnts Decorator Included",
      "Zero Travel Charge in Core Delhi NCR",
    ],
    ctaLabel: "VIEW UNDER ₹2,000",
    href: "/#catalog",
    featured: false,
  },
  {
    code: "TIER.02",
    name: "SIGNATURE ARCH & NEON",
    priceRange: "₹2,499 – ₹4,499",
    setupTime: "60–90 MIN",
    idealFor: "Birthdays, Anniversaries, Baby Welcome & Proposals",
    features: [
      "150–250 Chrome, Matte & Confetti Balloons",
      "Reusable Ring Stand / Sequin Backdrop Panel",
      "LED Neon Sign (Happy Birthday / Better Together)",
      "2 Verified Decorators + Spotlight Styling",
      "Priority 90-Minute Express Slot Lock",
    ],
    ctaLabel: "CONFIGURE SIGNATURE",
    href: "/packages/rose-gold-sequin-arch",
    featured: true,
  },
  {
    code: "TIER.03",
    name: "BESPOKE LUXE & EVENTS",
    priceRange: "₹4,999+",
    setupTime: "90–150 MIN",
    idealFor: "Weddings, Haldi/Mehndi, Baby Showers & Corporate Launches",
    features: [
      "300+ Organic Balloon Garlands & Fresh Florals",
      "Custom Acrylic Nameplate & Marigold / Drape Rigging",
      "Dedicated On-Site Lead Stylist & Post-Event Pickup",
      "Custom Pantone Palette Matching & Floor Lighting",
      "GST Invoice & Corporate Early-Morning Dispatch",
    ],
    ctaLabel: "REQUEST BESPOKE QUOTE",
    href: "/offers",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        {/* Header Matrix */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:border-r border-[#111111] space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.03 // FIXED-RATE PRICING SCHEDULE]
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              ALL-INCLUSIVE PRICING.
              <br />
              ITEMIZED TO THE RUPEE.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Every Himnts package includes fresh balloons, professional
              installation, wall-safe adhesives, and decorator transport across
              Delhi, Gurugram, Noida, and Faridabad. Reserve any slot with a
              fixed ₹499 advance.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white border-t lg:border-t-0 border-[#111111] flex flex-col justify-between">
            <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              BILLING PROTOCOL
            </div>
            <div className="divide-y divide-[#111111] font-mono text-xs uppercase">
              <div className="px-6 py-4 flex items-center justify-between">
                <span className="text-zinc-500">SLOT ADVANCE</span>
                <span className="font-bold">₹499 REFUNDABLE*</span>
              </div>
              <div className="px-6 py-4 flex items-center justify-between">
                <span className="text-zinc-500">BALANCE DUE</span>
                <span className="font-bold">AFTER HANDOVER</span>
              </div>
              <div className="px-6 py-4 flex items-center justify-between">
                <span className="text-zinc-500">PAYMENT MODES</span>
                <span className="font-bold">UPI / CARD / CASH</span>
              </div>
            </div>
            <Link
              className="flex items-center justify-between bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/offers"
            >
              <span>CHECK ACTIVE PROMO CODES</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* 3-Column Bordered Tier Matrix */}
        <section className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#111111] border-b border-[#111111]">
          {PRICING_TIERS.map((tier) => (
            <article
              key={tier.code}
              className={`flex flex-col justify-between ${
                tier.featured ? "bg-[#111111] text-white" : "bg-white text-[#111111]"
              }`}
            >
              <div>
                <div
                  className={`border-b px-6 py-3 flex items-center justify-between font-mono text-xs uppercase ${
                    tier.featured
                      ? "border-zinc-700 bg-[#FF4D00] text-white font-bold"
                      : "border-[#111111] bg-[#F9F9F8] text-zinc-600"
                  }`}
                >
                  <span>[{tier.code}]</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {tier.setupTime}
                  </span>
                </div>

                <div className="p-6 sm:p-8 space-y-5">
                  <div>
                    <h2 className="text-xl font-black uppercase tracking-tight">
                      {tier.name}
                    </h2>
                    <p
                      className={`mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums ${
                        tier.featured ? "text-[#FF4D00]" : "text-[#111111]"
                      }`}
                    >
                      {tier.priceRange}
                    </p>
                    <p
                      className={`mt-2 text-xs leading-relaxed ${
                        tier.featured ? "text-zinc-300" : "text-zinc-600"
                      }`}
                    >
                      {tier.idealFor}
                    </p>
                  </div>

                  <ul
                    className={`space-y-3 border-t pt-5 text-xs font-mono ${
                      tier.featured ? "border-zinc-800 text-zinc-200" : "border-[#D4D4D8] text-zinc-700"
                    }`}
                  >
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-[#FF4D00] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div
                className={`border-t ${
                  tier.featured ? "border-zinc-800" : "border-[#111111]"
                }`}
              >
                <Link
                  className={`flex w-full items-center justify-between px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                    tier.featured
                      ? "bg-[#FF4D00] text-white hover:bg-white hover:text-[#111111]"
                      : "bg-[#F9F9F8] text-[#111111] hover:bg-[#111111] hover:text-white"
                  }`}
                  href={tier.href}
                >
                  <span>{tier.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Full SKU Rate Card Table */}
        <section className="border-b border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-6 sm:px-10 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>ITEMIZED SKU RATE CARD ({SWISS_CATALOG.length} SETUPS)</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-zinc-300">
              <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
              ALL TAXES &amp; INSTALLATION INCLUDED
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#111111] bg-[#F9F9F8] font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                  <th className="px-6 py-3 border-r border-[#111111]">SKU</th>
                  <th className="px-6 py-3 border-r border-[#111111]">SETUP TITLE</th>
                  <th className="px-6 py-3 border-r border-[#111111]">OCCASION</th>
                  <th className="px-6 py-3 border-r border-[#111111]">SETUP TIME</th>
                  <th className="px-6 py-3 border-r border-[#111111]">FIXED PRICE</th>
                  <th className="px-6 py-3">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111] text-sm">
                {SWISS_CATALOG.map((item) => (
                  <tr
                    key={item.sku}
                    className="hover:bg-[#F9F9F8] transition-colors"
                  >
                    <td className="px-6 py-4 border-r border-[#111111] font-mono text-xs font-bold text-[#FF4D00] whitespace-nowrap">
                      {item.sku}
                    </td>
                    <td className="px-6 py-4 border-r border-[#111111] font-bold uppercase tracking-tight text-[#111111]">
                      {item.title}
                    </td>
                    <td className="px-6 py-4 border-r border-[#111111] font-mono text-xs uppercase text-zinc-600 whitespace-nowrap">
                      {item.occasion}
                    </td>
                    <td className="px-6 py-4 border-r border-[#111111] font-mono text-xs uppercase text-zinc-700 whitespace-nowrap">
                      {item.setupTime}
                    </td>
                    <td className="px-6 py-4 border-r border-[#111111] font-mono whitespace-nowrap tabular-nums">
                      <span className="font-bold text-[#111111]">
                        {formatINR(item.price)}
                      </span>{" "}
                      <del className="text-xs text-zinc-400">
                        {formatINR(item.mrp)}
                      </del>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#111111] hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                        href={`/packages/${item.id}`}
                      >
                        <span>CONFIGURE</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}