import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy | Himnts Celebrations",
  description:
    "How Himnts Celebrations collects, protects, and minimizes customer contact, venue address, and payment information across Delhi NCR.",
};

export default async function PrivacyPolicyPage() {
  const db = await readAdminDb();
  const { settings } = db;

  const sections = [
    {
      index: "01.",
      title: "Information We Collect",
      body: "When you book a celebration setup, request a custom venue quote, or create a customer account, we collect only your name, phone number, email address, venue address, pincode, and selected package details needed to dispatch a decorator crew.",
    },
    {
      index: "02.",
      title: "How We Use Your Data",
      body: "Your booking details are used strictly to schedule and dispatch our in-house decorator crew, coordinate society gate entry and arrival windows via phone/WhatsApp, send transactional emails (such as password recovery codes via Gmail SMTP), and schedule complimentary next-day rented prop collection.",
    },
    {
      index: "03.",
      title: "Payment Security & Razorpay",
      body: "Online advance slot locks (₹499) and full setup payments are processed via Razorpay. Himnts never stores full debit/credit card numbers, CVV codes, or UPI PINs on its servers; only verified Razorpay order IDs, payment IDs, and settlement status are retained.",
    },
    {
      index: "04.",
      title: "Session Cookies & Account Credentials",
      body: "Customer, worker, and studio portals use signed HttpOnly session cookies for authentication. Passwords are stored using salted scrypt cryptographic hashing and are never readable in plain text.",
    },
    {
      index: "05.",
      title: "Venue Photography & Zero Third-Party Sale",
      body: "We never sell, rent, or trade customer phone numbers or addresses to third-party event marketplaces or lead aggregators. Installation photos taken for internal quality verification are never published publicly without your explicit consent.",
    },
    {
      index: "06.",
      title: "Data Deletion & Support Contact",
      body: `To request correction or deletion of your customer account or venue inquiry records, email ${settings.conciergeEmail} or write to our studio desk at ${settings.studioAddress}.`,
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-12 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              LEGAL DOCUMENTATION · PRIVACY POLICY
            </p>
            <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              PRIVACY &amp; DATA PROTECTION.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Himnts Celebrations Pvt. Ltd. practices strict data minimization.
              We collect only what is operationally necessary to arrive on time
              and style your venue safely.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                <ShieldCheck className="h-4 w-4" />
                <span>PRIVACY CONTACT</span>
              </div>
              <p className="font-mono text-xs font-bold text-[#111111]">
                {settings.conciergeEmail}
              </p>
              <p className="font-mono text-xs text-zinc-600 uppercase">
                {settings.studioAddress}
              </p>
            </div>

            <Link
              className="flex items-center justify-between bg-[#111111] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors"
              href="/terms"
            >
              <span>READ TERMS OF SERVICE</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 bg-[#111111] gap-[1px] border-b border-[#111111]">
          {sections.map((section) => (
            <article key={section.index} className="bg-white p-6 sm:p-8 space-y-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                {section.index}
              </span>
              <h2 className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                {section.title}
              </h2>
              <p className="text-sm leading-relaxed text-zinc-700">
                {section.body}
              </p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
