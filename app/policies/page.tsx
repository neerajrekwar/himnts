import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";

export const metadata: Metadata = {
  title: "Service Areas, Policies & Guarantees",
  description:
    "Explore Himnts Delhi NCR service areas, cancellation and refund policy, 6-hour free rescheduling, wall-safe adhesive guarantee, and rented prop pickup terms.",
};

const SERVICE_ZONES = [
  {
    code: "ZONE 01",
    zone: "DWARKA & SOUTHWEST DELHI",
    pincodes: "110075, 110077, 110078, 110045",
    sla: "60–90 MIN EXPRESS",
    neighborhoods:
      "Dwarka Sectors 1–23, Palam Vihar Extension, Vasant Kunj, Janakpuri South",
  },
  {
    code: "ZONE 02",
    zone: "SOUTH DELHI & GREATER KAILASH",
    pincodes: "110016, 110017, 110019, 110024, 110048",
    sla: "90 MIN EXPRESS",
    neighborhoods:
      "GK I & II, Hauz Khas, Saket, Defence Colony, Safdarjung, Green Park, Panchsheel",
  },
  {
    code: "ZONE 03",
    zone: "GURUGRAM (DLF & GOLF COURSE RD)",
    pincodes: "122001, 122002, 122009, 122011, 122018",
    sla: "90 MIN EXPRESS",
    neighborhoods:
      "DLF Phases 1–5, Cyber City, Sushant Lok, Sohna Road, Golf Course Extension",
  },
  {
    code: "ZONE 04",
    zone: "NOIDA & GREATER NOIDA WEST",
    pincodes: "201301, 201304, 201305, 201309, 201318",
    sla: "90–120 MIN SAME-DAY",
    neighborhoods:
      "Sectors 15–62, Noida Expressway Sectors 128–150, Gaur City, Indirapuram",
  },
  {
    code: "ZONE 05",
    zone: "WEST & CENTRAL DELHI",
    pincodes: "110015, 110026, 110027, 110058, 110063",
    sla: "90 MIN EXPRESS",
    neighborhoods:
      "Punjabi Bagh, Rajouri Garden, Paschim Vihar, Patel Nagar, Connaught Place",
  },
  {
    code: "ZONE 06",
    zone: "FARIDABAD & GHAZIABAD",
    pincodes: "121001, 121002, 121007, 201010, 201014",
    sla: "2-HOUR SCHEDULED",
    neighborhoods:
      "NIT Faridabad, Sectors 14–21C, Greenfield Colony, Vaishali, Vasundhara",
  },
] as const;

export default function PoliciesAndAreasPage() {
  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      {/* Section Jump Strip */}
      <div className="border-b border-[#111111] bg-white flex overflow-x-auto divide-x divide-[#111111] font-mono text-xs font-bold uppercase tracking-wider">
        <a
          className="px-5 py-3 hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0"
          href="#service-areas"
        >
          01 / SERVICE AREAS
        </a>
        <a
          className="px-5 py-3 hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0"
          href="#cancellation"
        >
          02 / CANCELLATION
        </a>
        <a
          className="px-5 py-3 hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0"
          href="#wall-safety"
        >
          03 / WALL-SAFE SPEC
        </a>
        <a
          className="px-5 py-3 hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0"
          href="#on-time-guarantee"
        >
          04 / ON-TIME SLA
        </a>
        <a
          className="px-5 py-3 hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0"
          href="#privacy"
        >
          05 / PRIVACY &amp; TERMS
        </a>
      </div>

      <main>
        {/* Hero Band */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-12 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [DOC.01 // OPERATIONAL COMMITMENTS &amp; COVERAGE]
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter leading-[0.95] uppercase text-[#111111] text-balance">
              SERVICE AREAS, POLICIES &amp; GUARANTEES.
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-zinc-700 font-medium">
              Complete Delhi NCR same-day decorator dispatch matrix, 3M
              wall-safe installation protocol, rented prop collection windows,
              and transparent refund rules.
            </p>
          </div>
          <div className="lg:col-span-4 bg-white flex flex-col justify-between divide-y divide-[#111111]">
            <div className="p-6 space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                ON-TIME SLA CREDIT
              </p>
              <p className="font-mono text-3xl font-bold text-[#111111] tabular-nums">
                ₹500 INSTANT
              </p>
              <p className="text-xs text-zinc-600">
                Credited automatically if our crew arrives past your 2-hour
                booked window.
              </p>
            </div>
            <div className="p-6 space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                FREE RESCHEDULE WINDOW
              </p>
              <p className="font-mono text-3xl font-bold text-[#111111] tabular-nums">
                6 HRS PRIOR
              </p>
              <p className="text-xs text-zinc-600">
                Shift your date or arrival slot once at zero penalty up to 6
                hours before setup.
              </p>
            </div>
          </div>
        </section>

        {/* Section 1: Delhi NCR Service Areas Matrix */}
        <section
          className="scroll-mt-24 border-b border-[#111111]"
          id="service-areas"
        >
          <div className="border-b border-[#111111] bg-[#111111] text-white px-6 py-3.5 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>01 // DELHI NCR DISPATCH ZONES</span>
            <span className="text-[#FF4D00]">IN-HOUSE CREWS ONLY</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 bg-[#111111] gap-[1px]">
            {SERVICE_ZONES.map((item) => (
              <article
                key={item.code}
                className="bg-white p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-[#D4D4D8] pb-2.5 font-mono text-[11px] font-bold uppercase tracking-wider">
                    <span className="text-zinc-500">{item.code}</span>
                    <span className="text-[#FF4D00]">{item.sla}</span>
                  </div>
                  <h2 className="text-lg font-bold uppercase tracking-tight text-[#111111]">
                    {item.zone}
                  </h2>
                  <p className="text-xs leading-relaxed text-zinc-700">
                    {item.neighborhoods}
                  </p>
                </div>
                <p className="border-t border-[#D4D4D8] pt-3 font-mono text-[11px] font-semibold text-[#111111] tabular-nums">
                  PINCODES: {item.pincodes}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Section 2: Cancellation & Rescheduling */}
        <section
          className="scroll-mt-24 border-b border-[#111111] bg-white"
          id="cancellation"
        >
          <div className="border-b border-[#111111] bg-[#F9F9F8] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider">
            02 // CANCELLATION, REFUNDS &amp; RESCHEDULING PROTOCOL
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#111111]">
            <div className="p-6 sm:p-8 space-y-2.5">
              <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
                24+ HOURS PRIOR
              </p>
              <h3 className="text-lg font-bold uppercase tracking-tight">
                100% FULL REFUND
              </h3>
              <p className="text-sm leading-relaxed text-zinc-700">
                Cancel 24 hours or more before your booked arrival slot for a
                full refund back to your original UPI or card within 3–5
                business days.
              </p>
            </div>
            <div className="p-6 sm:p-8 space-y-2.5">
              <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
                UP TO 6 HOURS PRIOR
              </p>
              <h3 className="text-lg font-bold uppercase tracking-tight">
                FREE ONE-TIME RESCHEDULE
              </h3>
              <p className="text-sm leading-relaxed text-zinc-700">
                Plans shifted? Move your celebration date or 2-hour arrival
                window once at zero extra cost up to 6 hours before installation.
              </p>
            </div>
            <div className="p-6 sm:p-8 space-y-2.5">
              <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
                6–24 HOURS PRIOR
              </p>
              <h3 className="text-lg font-bold uppercase tracking-tight">
                100% STORE CREDIT
              </h3>
              <p className="text-sm leading-relaxed text-zinc-700">
                Same-day cancellations convert to 100% Himnts store credit valid
                for 6 months (excluding custom-fabricated name neon boards).
              </p>
            </div>
          </div>
        </section>

        {/* Section 3 & 4: Wall Safety, Prop Rentals & On-Time Guarantee */}
        <section className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#111111] border-b border-[#111111] bg-[#F9F9F8]">
          <div className="scroll-mt-24 p-6 sm:p-8 space-y-3" id="wall-safety">
            <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
              03 // SURFACE SAFETY
            </p>
            <h2 className="text-xl font-bold uppercase tracking-tight">
              WALL-SAFE ADHESIVE GUARANTEE
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              We never use nails, screws, or harsh cello-tape. Shimmer walls and
              brass floral rings stand on weighted freestanding frames, while
              balloon garlands mount with removable 3M low-tack architectural
              tabs.
            </p>
          </div>

          <div className="scroll-mt-24 p-6 sm:p-8 space-y-3" id="prop-rentals">
            <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
              04 // DISMANTLE WINDOW
            </p>
            <h2 className="text-xl font-bold uppercase tracking-tight">
              RENTED PROPS &amp; NEXT-DAY PICKUP
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              All latex, metallic, chrome, and foil balloons plus fresh flowers
              remain yours. Structural frames, sequin walls, brass rings, cake
              plinths, and neon signs include 24-hour use and complimentary
              next-day pickup.
            </p>
          </div>

          <div
            className="scroll-mt-24 p-6 sm:p-8 space-y-3"
            id="on-time-guarantee"
          >
            <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
              05 // PUNCTUALITY SLA
            </p>
            <h2 className="text-xl font-bold uppercase tracking-tight">
              100% ON-TIME ARRIVAL GUARANTEE
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              Your stylist crew arrives inside your booked 2-hour window and
              completes installation before guests arrive. Any operational delay
              on our side triggers an automatic{" "}
              <strong className="font-mono text-[#111111]">₹500</strong> instant
              cashback credit.
            </p>
          </div>
        </section>

        {/* Section 5: Privacy & Terms */}
        <section className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#111111] border-b border-[#111111] bg-white">
          <div className="scroll-mt-24 p-6 sm:p-8 space-y-3" id="privacy">
            <p className="font-mono text-xs font-bold uppercase text-zinc-500">
              LEGAL.01 // PRIVACY POLICY
            </p>
            <h2 className="text-xl font-bold uppercase tracking-tight">
              DATA MINIMIZATION &amp; VENUE PRIVACY
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              We collect only your name, phone number, and venue address to
              dispatch your decorator crew and share arrival telemetry via
              WhatsApp. We never sell customer contacts or publish home photos
              without explicit permission.
            </p>
          </div>

          <div className="scroll-mt-24 p-6 sm:p-8 space-y-3" id="terms">
            <p className="font-mono text-xs font-bold uppercase text-zinc-500">
              LEGAL.02 // TERMS OF SERVICE
            </p>
            <h2 className="text-xl font-bold uppercase tracking-tight">
              VENUE CLEARANCE &amp; POWER ACCESS
            </h2>
            <p className="text-sm leading-relaxed text-zinc-700">
              Customers ensure clear wall space (minimum 8ft × 8ft for shimmer
              setups), society gate entry approval where required, and one
              standard 220V outlet for neon or LED lighting. All listed prices
              include materials and styling labour.
            </p>
          </div>
        </section>

        {/* Direct Dispatch CTA Bar */}
        <section className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#111111] bg-[#F9F9F8]">
          <div className="md:col-span-8 p-6 sm:p-8">
            <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
              DELHI NCR STYLING DESK · 08:00 – 23:00 IST
            </p>
            <h2 className="mt-1 text-2xl font-bold uppercase tracking-tight">
              NEED A VENUE CHECK OR CUSTOM SLOT QUOTE?
            </h2>
          </div>
          <div className="md:col-span-4 grid grid-cols-2 divide-x divide-[#111111]">
            <a
              className="flex items-center justify-center gap-1.5 bg-[#FF4D00] px-4 py-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
              href="https://wa.me/919810000000?text=Hi%20Himnts!%20I%20have%20a%20question%20about%20policies%20or%20service%20areas."
              rel="noopener noreferrer"
              target="_blank"
            >
              <span>WHATSAPP</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link
              className="flex items-center justify-center gap-1.5 bg-white px-4 py-5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
              href="/packages/rose-gold-sequin-arch"
            >
              <span>BOOK</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
