import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Clock, Mail, MapPin, Phone } from "lucide-react";

import { ContactInquiryForm } from "@/components/himnts/ContactInquiryForm";
import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Studio & Custom Quotes | Himnts Decor",
  description:
    "Reach Himnts Celebrations in Dwarka Sector 12, New Delhi for custom neon signage, corporate events, or same-day decoration slot dispatch.",
};

export default async function ContactPage() {
  const db = await readAdminDb();
  const { settings } = db;
  const whatsappDigits = settings.whatsappNumber.replace(/\D/g, "") || "919810000000";
  const whatsappUrl = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
    "Hi Himnts Studio! I need a custom venue quote in Delhi NCR."
  )}`;

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left Studio Contact Specifications */}
        <section className="lg:col-span-5 p-6 sm:p-10 lg:border-r border-b lg:border-b-0 border-[#111111] flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              DIRECT STUDIO &amp; DISPATCH DESK
            </p>
            <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              CONTACT HIMNTS.
              <br />
              30-MIN RESPONSE.
            </h1>
            <p className="text-sm sm:text-base text-zinc-700 leading-relaxed">
              Need custom balloon color matching, early 7 AM corporate setup
              clearance, or multi-zone wedding decor? Message our Dwarka studio
              desk directly.
            </p>
          </div>

          <div className="border border-[#111111] bg-white divide-y divide-[#111111]">
            <div className="p-5 flex items-start gap-3.5">
              <Phone className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  DISPATCH PHONE &amp; WHATSAPP
                </p>
                <p className="font-mono text-sm font-bold text-[#111111] tabular-nums">
                  {settings.supportPhone}
                </p>
              </div>
            </div>

            <div className="p-5 flex items-start gap-3.5">
              <Mail className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  CONCIERGE EMAIL
                </p>
                <p className="font-mono text-sm font-bold text-[#111111]">
                  {settings.conciergeEmail}
                </p>
              </div>
            </div>

            <div className="p-5 flex items-start gap-3.5">
              <MapPin className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  CENTRAL STYLING HUB
                </p>
                <p className="font-mono text-xs font-bold uppercase text-[#111111] leading-relaxed">
                  {settings.studioAddress}
                </p>
              </div>
            </div>

            <div className="p-5 flex items-start gap-3.5">
              <Clock className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
              <div className="space-y-1">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  STUDIO HOURS
                </p>
                <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                  {settings.operatingHours}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              className="flex items-center justify-between rounded-none bg-[#111111] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors"
              href={whatsappUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span>CHAT ON WHATSAPP</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link
              className="flex items-center justify-between rounded-none border border-[#111111] bg-white px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
              href="/track"
            >
              <span>TRACK AN ORDER</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* Right Inquiry Form */}
        <section className="lg:col-span-7 bg-white flex flex-col justify-between">
          <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>VENUE QUOTE &amp; BESPOKE INQUIRY FORM</span>
            <span className="text-[#FF4D00]">DELHI NCR ONLY</span>
          </div>

          <div className="p-6 sm:p-10 my-auto">
            <ContactInquiryForm />
          </div>
        </section>
      </main>
    </div>
  );
}
