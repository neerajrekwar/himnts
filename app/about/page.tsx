import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ShieldCheck } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { listWorkerProfiles, readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Himnts Decor | Architectural Event Styling Studio",
  description:
    "Meet Himnts Celebrations in Dwarka, New Delhi — fixed-price same-day balloon, floral, and neon installations executed by uniformed in-house decorator crews.",
};

const PROCESS_PILLARS = [
  {
    index: "01.",
    title: "In-House Trained Crews",
    summary:
      "Every installation is executed by uniformed Himnts technicians dispatched from our Dwarka Sector 12 hub — never unvetted third-party brokers.",
  },
  {
    index: "02.",
    title: "Zero Wall-Damage Engineering",
    summary:
      "We rely on weighted freestanding brass frames and architectural 3M low-tack adhesives so painted walls, wallpaper, and woodwork stay untouched.",
  },
  {
    index: "03.",
    title: "Upfront Fixed Pricing",
    summary:
      "Materials, lighting rigs, technician labor, and next-day rented prop collection are priced transparently upfront — lock any slot for ₹499.",
  },
  {
    index: "04.",
    title: "On-Time Arrival SLA",
    summary:
      "Crews arrive inside your chosen 2-hour window across Delhi NCR. Any operational delay triggers an automatic ₹500 instant credit.",
  },
] as const;

export default async function AboutPage() {
  const db = await readAdminDb();
  const activePackages = db.packages.filter((p) => p.status === "Active");
  const activeAreas = db.serviceAreas.filter((a) => a.isActive);
  const workerProfiles = listWorkerProfiles(db);
  const totalPincodes = new Set(
    activeAreas.flatMap((area) => area.pincodes)
  ).size;

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-12 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              STUDIO PROFILE · DWARKA, NEW DELHI
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111] text-balance">
              ARCHITECTURAL DECOR.
              <br />
              PUNCTUAL BY DESIGN.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-zinc-700 font-medium">
              Himnts was built to replace opaque vendor quotes and late local
              decorators with precision-engineered celebration setups. From
              90-minute milestone birthday arches to intimate Haldi and corporate
              launch backdrops, every installation follows a strict studio
              specification.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                className="inline-flex items-center gap-2 rounded-none bg-[#FF4D00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
                href="/catalog"
              >
                <span>EXPLORE DECOR CATALOG</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex items-center gap-2 rounded-none border border-[#111111] bg-white px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                href="/workers"
              >
                <span>MEET PRO DECORATORS</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white flex flex-col justify-between divide-y divide-[#111111]">
            <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              OPERATIONAL SNAPSHOT
            </div>
            <div className="p-6 space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                EXPRESS DISPATCH HUBS
              </p>
              <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
                {activeAreas.length} NCR ZONES · {totalPincodes}+ PINCODES
              </p>
            </div>
            <div className="p-6 space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                CATALOG &amp; PRO CREWS
              </p>
              <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
                {activePackages.length} SETUPS · {workerProfiles.length} TEAMS
              </p>
            </div>
            <div className="p-6 space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                CENTRAL STYLING STUDIO
              </p>
              <p className="font-mono text-xs font-bold uppercase text-[#111111] leading-relaxed">
                {db.settings.studioAddress}
              </p>
              <p className="font-mono text-[11px] text-zinc-600 uppercase">
                {db.settings.operatingHours}
              </p>
            </div>
          </div>
        </section>

        {/* Four Engineering Pillars */}
        <section className="border-b border-[#111111]">
          <div className="bg-[#111111] text-white px-6 sm:px-10 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>HOW HIMNTS OPERATES</span>
            <span className="text-[#FF4D00]">STANDARD OPERATING PROTOCOL</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#111111] bg-white">
            {PROCESS_PILLARS.map((pillar) => (
              <article
                key={pillar.index}
                className="p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                    {pillar.index}
                  </span>
                  <h2 className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                    {pillar.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-700">
                    {pillar.summary}
                  </p>
                </div>
                <div className="border-t border-[#D4D4D8] pt-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                  <span>INCLUDED ON EVERY ORDER</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Studio Checklist & Quality Standard */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111] bg-[#F9F9F8]">
          <div className="lg:col-span-6 p-6 sm:p-10 lg:border-r border-[#111111] space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              MATERIAL SPECIFICATION
            </p>
            <h2 className="text-3xl font-black uppercase tracking-tighter text-[#111111]">
              DESIGNED FOR APARTMENTS, HOMES &amp; COMMERCIAL LOBBIES.
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              Every balloon, LED neon script, sequin backdrop panel, and fresh
              marigold garland is quality-checked and barcode-tagged at our
              Dwarka studio before dispatch.
            </p>
            <ul className="space-y-3 pt-2">
              {[
                "Heavy-gauge double-stuffed latex and chrome balloons rated for 48+ hours indoor longevity",
                "Weighted freestanding steel & brushed brass frames — zero wall nails or drilling",
                "Warm 2700K architectural LED neon and fairy drapes inspected prior to loading",
                "Complimentary 24-hour next-day dismantle & prop pickup by our dispatch team",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-[#111111]"
                >
                  <Check className="h-4 w-4 text-[#FF4D00] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 bg-white p-6 sm:p-10 flex flex-col justify-between gap-6 border-t lg:border-t-0 border-[#111111]">
            <div className="space-y-3">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                PLANNING AN EVENT IN DELHI NCR?
              </p>
              <h2 className="text-3xl font-black uppercase tracking-tighter text-[#111111]">
                TALK TO OUR STYLING DESK OR CHECK YOUR PINCODE.
              </h2>
              <p className="text-sm leading-relaxed text-zinc-700">
                Share your celebration date, wall measurements, or custom color
                palette. Our studio team responds within 30 minutes daily.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                className="flex items-center justify-between rounded-none bg-[#FF4D00] px-5 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
                href="/contact"
              >
                <span>CONTACT STUDIO DESK</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                className="flex items-center justify-between rounded-none border border-[#111111] bg-[#F9F9F8] px-5 py-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                href="/service-areas"
              >
                <span>CHECK MY PINCODE</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
