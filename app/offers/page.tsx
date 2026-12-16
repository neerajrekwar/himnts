import Link from "next/link";
import { ArrowRight, Check, Percent, ShieldCheck, Tag, Zap } from "lucide-react";

import BookingForm from "@/components/BookingForm";
import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { formatINR } from "@/data/himnts-catalog";

export const metadata = {
  title: "Offers & Promo Codes | HIMNTS // DECOR",
  description:
    "Active transparent discount codes, flat festive offers, and instant booking dispatch across Delhi NCR.",
};

const ACTIVE_OFFERS = [
  {
    code: "WELCOME15",
    index: "OFFER.01",
    title: "FIRST BOOKING FLAT 15% OFF",
    discount: "15% OFF",
    minOrder: 1499,
    maxDiscount: 600,
    scope: "ALL BIRTHDAY & ANNIVERSARY SETUPS",
    notes: "Applies automatically on first phone number across Delhi NCR.",
  },
  {
    code: "HALDI500",
    index: "OFFER.02",
    title: "WEDDING HALDI & MEHNDI CREDIT",
    discount: "₹500 OFF",
    minOrder: 3999,
    maxDiscount: 500,
    scope: "HALDI, MEHNDI & SANGEET BACKDROPS",
    notes: "Valid on marigold drapes, floral arches, and custom welcome boards.",
  },
  {
    code: "OFFICE20",
    index: "OFFER.03",
    title: "CORPORATE & INAUGURATION RATE",
    discount: "20% OFF",
    minOrder: 4999,
    maxDiscount: 1500,
    scope: "OFFICE MILESTONES & RIBBON CUTTING",
    notes: "GST invoice provided. Early morning 07:00 AM setup slots eligible.",
  },
  {
    code: "BABY300",
    index: "OFFER.04",
    title: "WELCOME BABY & BABY SHOWER",
    discount: "₹300 OFF",
    minOrder: 1999,
    maxDiscount: 300,
    scope: "HOME & HOSPITAL ROOM WELCOME",
    notes: "Includes 100% latex-safe pastel balloons and zero-residue wall tape.",
  },
];

export default function OffersPage() {
  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        {/* Hero Band */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:border-r border-[#111111] space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.04 // TRANSPARENT PROMO &amp; OFFER MATRIX]
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              VERIFIED DISCOUNTS.
              <br />
              ZERO HIDDEN FEES.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Apply any active promo code directly during slot checkout or quote
              confirmation. Every discounted setup retains our full wall-safe
              adhesive guarantee and 90-minute express dispatch eligibility.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white border-t lg:border-t-0 border-[#111111] flex flex-col justify-between">
            <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              PROMO POLICY SUMMARY
            </div>
            <div className="divide-y divide-[#111111] font-mono text-xs uppercase">
              <div className="px-6 py-4 flex items-center justify-between gap-3">
                <span className="text-zinc-500">ACTIVE CODES</span>
                <span className="font-bold text-[#111111]">04 VERIFIED</span>
              </div>
              <div className="px-6 py-4 flex items-center justify-between gap-3">
                <span className="text-zinc-500">SLOT LOCK ADVANCE</span>
                <span className="font-bold text-[#111111]">₹499 FIXED</span>
              </div>
              <div className="px-6 py-4 flex items-center justify-between gap-3">
                <span className="text-zinc-500">STACKING RULE</span>
                <span className="font-bold text-[#111111]">1 CODE / ORDER</span>
              </div>
            </div>
            <Link
              className="flex items-center justify-between bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/#catalog-matrix"
            >
              <span>BROWSE ELIGIBLE SETUPS</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Active Promo Codes 2x2 Architectural Matrix */}
        <section className="border-b border-[#111111]">
          <div className="bg-[#111111] text-white px-6 sm:px-10 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>ACTIVE PROMO CODES // DELHI NCR</span>
            <span className="text-[#FF4D00]">LIVE REDEMPTION</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#111111]">
            {ACTIVE_OFFERS.map((offer, idx) => (
              <article
                key={offer.code}
                className={`bg-white flex flex-col justify-between ${
                  idx < 2 ? "md:border-b border-[#111111]" : ""
                }`}
              >
                <div>
                  <div className="border-b border-[#111111] px-6 py-3 flex items-center justify-between font-mono text-xs">
                    <span className="font-bold text-zinc-500">
                      [{offer.index}]
                    </span>
                    <span className="inline-flex items-center gap-1.5 bg-[#FF4D00] text-white px-2.5 py-0.5 font-bold uppercase tracking-wider">
                      <Percent className="h-3 w-3" />
                      {offer.discount}
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xl font-black uppercase tracking-tight text-[#111111]">
                        {offer.title}
                      </h2>
                    </div>

                    <div className="flex items-center justify-between border border-[#111111] bg-[#F9F9F8] px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-[#FF4D00]" />
                        <span className="font-mono text-xs uppercase text-zinc-600">
                          PROMO CODE:
                        </span>
                      </div>
                      <span className="font-mono text-base font-black tracking-widest text-[#111111]">
                        {offer.code}
                      </span>
                    </div>

                    <p className="text-sm text-zinc-700 leading-relaxed">
                      {offer.notes}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px] uppercase text-zinc-600">
                      <div className="border border-[#D4D4D8] px-3 py-2">
                        <span className="block text-zinc-400">MIN ORDER</span>
                        <span className="font-bold text-[#111111] tabular-nums">
                          {formatINR(offer.minOrder)}
                        </span>
                      </div>
                      <div className="border border-[#D4D4D8] px-3 py-2">
                        <span className="block text-zinc-400">MAX SAVING</span>
                        <span className="font-bold text-[#111111] tabular-nums">
                          {formatINR(offer.maxDiscount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#111111] px-6 py-3 flex items-center justify-between gap-4 bg-[#F9F9F8]">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-600 truncate">
                    {offer.scope}
                  </span>
                  <Link
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#111111] hover:text-[#FF4D00] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    href="/#catalog-matrix"
                  >
                    <span>APPLY NOW</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Direct Dispatch Request Form */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-5 p-6 sm:p-10 lg:border-r border-[#111111] space-y-6 bg-[#F9F9F8]">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.05 // CUSTOM QUOTE WITH PROMO]
            </p>
            <h2 className="text-3xl font-black uppercase tracking-tight leading-tight text-[#111111]">
              LOCK AN OFFER ON A CUSTOM BRIEF
            </h2>
            <p className="text-sm text-zinc-700 leading-relaxed">
              Need bulk balloons, corporate branding, or multi-room wedding
              styling? Submit your event details and mention your promo code —
              our dispatch desk locks pricing within 10 minutes.
            </p>
            <ul className="space-y-3 border-t border-[#111111] pt-5 font-mono text-xs uppercase text-[#111111]">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 text-[#FF4D00] shrink-0" />
                <span>ZERO CONVENIENCE OR PLATFORM SURCHARGES</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Zap className="h-4 w-4 text-[#FF4D00] shrink-0" />
                <span>90-MIN EXPRESS SLOT AVAILABILITY CHECK</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#FF4D00] shrink-0" />
                <span>WALL-SAFE RESIDUE-FREE ADHESIVE GUARANTEE</span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 bg-white border-t lg:border-t-0 border-[#111111]">
            <BookingForm />
          </div>
        </section>
      </main>
    </div>
  );
}