import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { ServiceAreaChecker } from "@/components/himnts/ServiceAreaChecker";
import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { formatINR } from "@/data/himnts-catalog";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Delhi NCR Service Areas & Express Pincodes | Himnts Decor",
  description:
    "Check live decorator dispatch availability by 6-digit pincode across Dwarka, South Delhi, Gurugram, Noida, West Delhi, and Faridabad.",
};

export default async function ServiceAreasPage() {
  const db = await readAdminDb();
  const activeAreas = db.serviceAreas.filter((area) => area.isActive);

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        {/* Hero + Live Checker */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-7 p-6 sm:p-10 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              DELHI NCR COVERAGE · LIVE PINCODE LOOKUP
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111] text-balance">
              EXPRESS DISPATCH
              <br />
              ACROSS DELHI NCR.
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Verify your 6-digit venue pincode instantly to check same-day
              90-minute arrival eligibility, delivery fees, and nearest crew
              staging hub.
            </p>

            <ServiceAreaChecker />
          </div>

          <div className="lg:col-span-5 bg-white flex flex-col justify-between divide-y divide-[#111111]">
            <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              DISPATCH SLA SUMMARY
            </div>
            <div className="p-6 space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                SAME-DAY CUTOFF WINDOW
              </p>
              <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
                {db.settings.sameDayCutoffHours} HRS BEFORE SLOT
              </p>
              <p className="text-xs text-zinc-600">
                Book at least {db.settings.sameDayCutoffHours} hours prior to
                any open arrival window for guaranteed same-day styling.
              </p>
            </div>
            <div className="p-6 space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                STANDARD NCR TRAVEL FEE
              </p>
              <p className="font-mono text-3xl font-black text-[#111111]">
                ₹0 CORE ZONES
              </p>
              <p className="text-xs text-zinc-600">
                Zero conveyance fee across Dwarka, South Delhi, Gurugram DLF,
                West Delhi, and Noida core sectors.
              </p>
            </div>
            <Link
              className="flex items-center justify-between bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
              href="/catalog"
            >
              <span>BROWSE SAME-DAY ELIGIBLE SETUPS</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Live Zones Matrix from Neon DB */}
        <section className="border-b border-[#111111]">
          <div className="bg-[#111111] text-white px-6 sm:px-10 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>ACTIVE DELHI NCR HUBS ({activeAreas.length})</span>
            <span className="text-[#FF4D00]">IN-HOUSE STAGING CREWS</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-[#111111] gap-[1px]">
            {activeAreas.map((area, index) => (
              <article
                key={area.id}
                className="bg-white p-6 sm:p-8 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-[#D4D4D8] pb-2.5 font-mono text-[11px] font-bold uppercase tracking-wider">
                    <span className="text-zinc-500">
                      ZONE 0{index + 1} · {area.city}
                    </span>
                    <span className="text-[#FF4D00]">{area.expressSla}</span>
                  </div>

                  <h2 className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                    {area.zoneName}
                  </h2>

                  <div className="space-y-1 font-mono text-xs">
                    <span className="text-zinc-500 uppercase block">
                      COVERED PINCODES
                    </span>
                    <p className="font-bold text-[#111111] tabular-nums leading-relaxed">
                      {area.pincodes.join(" · ")}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#D4D4D8] pt-3 flex items-center justify-between font-mono text-xs uppercase">
                  <span className="text-zinc-600">
                    TRAVEL FEE:{" "}
                    <strong className="text-[#111111]">
                      {area.deliveryFee === 0
                        ? "FREE"
                        : formatINR(area.deliveryFee)}
                    </strong>
                  </span>
                  <span className="font-bold text-[#111111]">
                    {area.isSameDayAvailable ? "SAME-DAY" : "SCHEDULED"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Outer NCR Custom Inquiry Band */}
        <section className="p-6 sm:p-10 bg-white flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              OUTSIDE LISTED PINCODES?
            </p>
            <h2 className="text-2xl font-bold uppercase tracking-tight text-[#111111]">
              WE DISPATCH TO CHATTARPUR FARMS, SOHNA &amp; GREATER NOIDA ON REQUEST.
            </h2>
          </div>
          <Link
            className="inline-flex items-center gap-2 rounded-none bg-[#111111] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors shrink-0"
            href="/contact"
          >
            <span>REQUEST CUSTOM DISPATCH</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
