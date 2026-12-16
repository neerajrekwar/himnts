import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import {
  FaqDirectoryClient,
  type FaqEntry,
} from "@/components/himnts/FaqDirectoryClient";
import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Himnts Decor",
  description:
    "Answers on ₹499 slot booking, same-day 90-minute express setup across Delhi NCR, zero-damage 3M wall mounting, rented prop pickup, and refunds.",
};

export default async function FaqPage() {
  const db = await readAdminDb();
  const { settings } = db;

  const faqItems: FaqEntry[] = [
    {
      id: "faq-advance-lock",
      category: "BOOKING & PAYMENT",
      question: "How does the ₹499 advance slot lock work?",
      answer:
        "You can lock any celebration date and 2-hour arrival window across Delhi NCR by paying just ₹499 upfront via UPI, card, or Razorpay. The remaining balance is payable cleanly after your crew finishes installation and you approve the setup.",
    },
    {
      id: "faq-payment-methods",
      category: "BOOKING & PAYMENT",
      question: "What payment methods are accepted and do you issue GST invoices?",
      answer:
        "We accept UPI (GPay, PhonePe, Paytm), credit/debit cards, net banking via Razorpay, as well as Pay After Setup balance settlement. Corporate and store inauguration orders receive proper GST tax invoices automatically.",
    },
    {
      id: "faq-same-day",
      category: "SAME-DAY DISPATCH",
      question: "How fast can a decorator crew reach my venue for same-day setup?",
      answer: `Core Delhi NCR zones (Dwarka, South Delhi, Gurugram DLF, Noida, West Delhi) qualify for 60–90 minute express dispatch when booked at least ${settings.sameDayCutoffHours} hours prior to your arrival slot. Emergency last-minute slots are also supported on checkout.`,
    },
    {
      id: "faq-setup-time",
      category: "SAME-DAY DISPATCH",
      question: "How long does installation take inside the apartment or office?",
      answer:
        "Most birthday, anniversary, and baby welcome setups take 60 to 75 minutes from arrival. Larger Haldi brass ring stages and Mehendi canopy lounges take 90 to 105 minutes. Our crew brings electric balloon pumps, extension cords, and ladders.",
    },
    {
      id: "faq-wall-safe",
      category: "WALL SAFETY & PROPS",
      question: "Will balloon garlands or backdrops peel paint or damage my wall?",
      answer:
        "No. We never nail, drill, or use harsh cello-tape on residential walls. Heavy sequin shimmer walls, acrylic boards, and brass Haldi rings stand on weighted freestanding metal frames, and balloon accents use removable low-tack 3M architectural strips.",
    },
    {
      id: "faq-rented-pickup",
      category: "WALL SAFETY & PROPS",
      question: "Which items do we keep vs. which rented props are picked up?",
      answer:
        "All balloons, fresh marigold/rose florals, ribbons, and custom vinyl name decals are yours to keep. Structural frames, sequin backdrop walls, LED neon signs, brass urlis, and cake plinths remain on a 24-hour rental and our pickup crew collects them the next day at no extra cost.",
    },
    {
      id: "faq-space-power",
      category: "WALL SAFETY & PROPS",
      question: "What wall space and power outlets should I keep ready?",
      answer:
        "For standard arch & shimmer wall setups, clear an 8ft × 8ft floor-to-wall zone near one standard 220V electrical socket (used for air pumps during setup and for glowing neon/fairy lights afterward). Please pre-approve society gate entry for 2 technicians.",
    },
    {
      id: "faq-reschedule",
      category: "CANCELLATION",
      question: "Can I reschedule or cancel my celebration booking?",
      answer: `Yes. You receive a 100% full refund when cancelling at least ${settings.fullRefundHours} hours before your slot, and one free date or time-slot reschedule up to ${settings.freeRescheduleHours} hours prior. Cancellations between ${settings.freeRescheduleHours} and ${settings.fullRefundHours} hours convert to 100% store credit valid for 6 months.`,
    },
    {
      id: "faq-ontime-sla",
      category: "CANCELLATION",
      question: "What happens if your decorator crew is delayed?",
      answer:
        "Every booking carries our On-Time Arrival Guarantee. If our assigned stylist team arrives past your scheduled 2-hour arrival window due to an operational delay on our end, ₹500 is automatically credited back on your order.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        {/* Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-12 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              CLIENT HELP DESK · OPERATIONAL ANSWERS
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              FREQUENTLY ASKED QUESTIONS.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Clear answers on ₹499 slot locks, 3M wall-safe installation,
              24-hour rented prop pickups, same-day dispatch cutoffs, and
              cancellation guarantees.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white p-6 sm:p-8 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                STILL HAVE A VENUE QUESTION?
              </p>
              <p className="text-sm text-zinc-700 leading-relaxed">
                Share wall dimensions or society gate instructions with our
                Dwarka styling desk ({settings.operatingHours}).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                className="flex items-center justify-between rounded-none bg-[#FF4D00] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
                href="/contact"
              >
                <span>CONTACT US</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                className="flex items-center justify-between rounded-none border border-[#111111] bg-[#F9F9F8] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                href="/policies"
              >
                <span>POLICIES</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Interactive Searchable Accordion */}
        <FaqDirectoryClient items={faqItems} />
      </main>
    </div>
  );
}
