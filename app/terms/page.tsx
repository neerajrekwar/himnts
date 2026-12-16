import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service & Refund Policy | Himnts Celebrations",
  description:
    "Booking advance terms, cancellation and refund timelines, 24-hour rented prop custody, venue access rules, and on-time arrival guarantees.",
};

export default async function TermsPage() {
  const db = await readAdminDb();
  const { settings } = db;

  const clauses = [
    {
      index: "01.",
      title: "Booking Confirmation & Advance Lock",
      body: "Slots are reserved upon payment of the ₹499 advance lock (or full package payment) via Razorpay or verified studio confirmation. Remaining balance on Pay After Setup bookings is due immediately after installation handover at the venue.",
    },
    {
      index: "02.",
      title: "Cancellation & Refund Schedule",
      body: `Cancellations requested ${settings.fullRefundHours}+ hours before the scheduled arrival slot receive a 100% refund to the original payment method within 3–5 business days. Cancellations between ${settings.freeRescheduleHours} and ${settings.fullRefundHours} hours prior receive 100% Himnts store credit valid for 6 months (excluding custom-fabricated neon boards).`,
    },
    {
      index: "03.",
      title: "Complimentary Rescheduling",
      body: `Customers may move their celebration date or 2-hour arrival window once at zero penalty up to ${settings.freeRescheduleHours} hours before installation, subject to slot availability in their Delhi NCR service zone.`,
    },
    {
      index: "04.",
      title: "Rented Props & 24-Hour Dismantle Custody",
      body: "Structural metal arches, shimmer sequin panels, acrylic plinths, brass rings, urlis, and LED neon signs are provided on a 24-hour rental basis. Customers must safeguard rented props indoors until our complimentary next-day pickup crew collects them. Missing or broken rented hardware is billed at studio replacement cost.",
    },
    {
      index: "05.",
      title: "Venue Access, Wall Space & Power Supply",
      body: "Customers agree to provide clear floor-to-wall access (minimum 8ft × 8ft for backdrop setups), pre-approved residential society or commercial gate entry for technicians, and one working 220V power socket for electric balloon inflators and LED lighting.",
    },
    {
      index: "06.",
      title: "On-Time Arrival SLA Guarantee",
      body: "Our crew is committed to arriving within your confirmed 2-hour booking window. If our team is delayed due to an operational lapse on our side, an automatic ₹500 SLA credit applies to your booking.",
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-12 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              LEGAL DOCUMENTATION · TERMS OF SERVICE
            </p>
            <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              TERMS, REFUNDS &amp; PROP RENTALS.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Clear operational terms governing celebration bookings, ₹499 slot
              advance payments, cancellations, rented backdrop custody, and
              on-time arrival credits across Delhi NCR.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                <FileText className="h-4 w-4" />
                <span>GOVERNING ENTITY</span>
              </div>
              <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                HIMNTS CELEBRATIONS PVT. LTD.
              </p>
              <p className="font-mono text-xs text-zinc-600 uppercase">
                JURISDICTION: NEW DELHI, INDIA
              </p>
            </div>

            <Link
              className="flex items-center justify-between bg-[#111111] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors"
              href="/privacy"
            >
              <span>READ PRIVACY POLICY</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 bg-[#111111] gap-[1px] border-b border-[#111111]">
          {clauses.map((clause) => (
            <article key={clause.index} className="bg-white p-6 sm:p-8 space-y-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                {clause.index}
              </span>
              <h2 className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                {clause.title}
              </h2>
              <p className="text-sm leading-relaxed text-zinc-700">
                {clause.body}
              </p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
