import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FileText,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Service Areas, Policies & Guarantees",
  description:
    "Explore Himnts Delhi NCR service areas, cancellation and refund policy, 6-hour free rescheduling, wall-safe adhesive guarantee, and rented prop pickup terms.",
};

const SERVICE_ZONES = [
  {
    zone: "Dwarka & Southwest Delhi",
    pincodes: "110075, 110077, 110078, 110045",
    sla: "60–90 Min Express",
    neighborhoods:
      "Dwarka Sectors 1–23, Palam Vihar Extension, Vasant Kunj, Janakpuri South",
  },
  {
    zone: "South Delhi & Greater Kailash",
    pincodes: "110016, 110017, 110019, 110024, 110048",
    sla: "90 Min Express",
    neighborhoods:
      "GK I & II, Hauz Khas, Saket, Defence Colony, Safdarjung, Green Park, Panchsheel",
  },
  {
    zone: "Gurugram (DLF & Golf Course Rd)",
    pincodes: "122001, 122002, 122009, 122011, 122018",
    sla: "90 Min Express",
    neighborhoods:
      "DLF Phases 1–5, Cyber City, Sushant Lok, Sohna Road, Golf Course Extension",
  },
  {
    zone: "Noida & Greater Noida West",
    pincodes: "201301, 201304, 201305, 201309, 201318",
    sla: "90–120 Min Same-Day",
    neighborhoods:
      "Sectors 15–62, Noida Expressway Sectors 128–150, Gaur City, Indirapuram",
  },
  {
    zone: "West & Central Delhi",
    pincodes: "110015, 110026, 110027, 110058, 110063",
    sla: "90 Min Express",
    neighborhoods:
      "Punjabi Bagh, Rajouri Garden, Paschim Vihar, Patel Nagar, Connaught Place",
  },
  {
    zone: "Faridabad & Ghaziabad",
    pincodes: "121001, 121002, 121007, 201010, 201014",
    sla: "2-Hour Scheduled",
    neighborhoods:
      "NIT Faridabad, Sectors 14–21C, Greenfield Colony, Vaishali, Vasundhara",
  },
] as const;

export default function PoliciesAndAreasPage() {
  return (
    <div className="min-h-screen bg-[#272838] text-[#F9F8F8]">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[#7E7F9A]/30 bg-[#272838]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0"
            href="/"
          >
            <span
              aria-hidden="true"
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#323347]"
            >
              <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] border-2 border-[#F3DE8A]" />
              <span className="absolute h-1.5 w-1.5 rounded-full bg-[#EB9486]" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-[#F9F8F8]">
              Himnts
            </span>
          </Link>

          <nav
            aria-label="Policy page navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#DFDFE8]"
          >
            <a className="hover:text-[#F9F8F8]" href="#service-areas">
              Service Areas
            </a>
            <a className="hover:text-[#F9F8F8]" href="#cancellation">
              Cancellation
            </a>
            <a className="hover:text-[#F9F8F8]" href="#wall-safety">
              Wall Safety
            </a>
            <a className="hover:text-[#F9F8F8]" href="#privacy">
              Privacy &amp; Terms
            </a>
          </nav>

          <Link
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B] whitespace-nowrap shrink-0"
            href="/packages/rose-gold-sequin-arch"
          >
            <span>Book a Setup</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {/* Hero Header */}
        <div className="space-y-4 border-b border-[#7E7F9A]/30 pb-10">
          <Link
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B5B6CA] hover:text-[#F9F8F8]"
            href="/"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Home</span>
          </Link>
          <p className="text-xs font-semibold tracking-wider text-[#F3DE8A] uppercase">
            Transparent Customer Commitments
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F9F8F8] text-balance">
            Service Areas, Policies &amp; Guarantees
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#B5B6CA]">
            Everything you need to know about our Delhi NCR same-day decorator
            coverage, wall protection standards, rented prop collection, and
            hassle-free cancellation policy.
          </p>
        </div>

        {/* Section 1: Service Areas */}
        <section className="scroll-mt-24 space-y-6" id="service-areas">
          <div className="flex items-center gap-2.5">
            <MapPin className="h-5 w-5 text-[#F3DE8A]" />
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
              Delhi NCR Service Areas
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#DFDFE8] max-w-3xl">
            Our in-house trained decorators dispatch from regional hubs in
            Dwarka, South Delhi, Gurugram, and Noida to ensure on-time setup
            without third-party handoffs.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SERVICE_ZONES.map((item) => (
              <div
                key={item.zone}
                className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-[#F9F8F8]">
                    {item.zone}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#F3DE8A] whitespace-nowrap shrink-0">
                    {item.sla}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#DFDFE8]">
                  {item.neighborhoods}
                </p>
                <p className="font-mono text-[11px] text-[#B5B6CA] tabular-nums pt-1">
                  Key pincodes: {item.pincodes}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Cancellation & Rescheduling */}
        <section
          className="scroll-mt-24 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 sm:p-8 space-y-4"
          id="cancellation"
        >
          <div className="flex items-center gap-2.5">
            <RotateCcw className="h-5 w-5 text-[#F3DE8A]" />
            <h2 className="font-display text-2xl font-semibold text-[#F9F8F8]">
              Cancellation, Refunds &amp; Free Rescheduling
            </h2>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-[#DFDFE8]">
            <li>
              <strong className="text-[#F9F8F8]">
                Free Rescheduling (Up to 6 Hours Prior):
              </strong>{" "}
              Plans changed? Reschedule your celebration date or 2-hour arrival
              window once at zero extra cost up to 6 hours before your booked
              slot.
            </li>
            <li>
              <strong className="text-[#F9F8F8]">
                100% Full Refund (24+ Hours Prior):
              </strong>{" "}
              Cancel 24 hours or more before your slot for a full refund to your
              original UPI or card account within 3–5 business days.
            </li>
            <li>
              <strong className="text-[#F9F8F8]">
                Same-Day / Custom Print Cancellations:
              </strong>{" "}
              Orders cancelled within 6–24 hours qualify for 100% store credit
              valid for 6 months (excluding custom-printed acrylic or name neon
              signs already fabricated).
            </li>
          </ul>
        </section>

        {/* Section 3: Wall Safety & Rented Props */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section
            className="scroll-mt-24 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-3"
            id="wall-safety"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                Wall-Safe Adhesive Guarantee
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#DFDFE8]">
              We never use nails, screws, or harsh cello-tape. All shimmer
              backdrops and floral rings sit on weighted freestanding frames,
              while organic balloon garlands use removable 3M architectural
              low-tack tabs engineered for emulsion and textured interior walls.
            </p>
          </section>

          <section
            className="scroll-mt-24 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-3"
            id="prop-rentals"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#F3DE8A]" />
              <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                Rented Props &amp; Next-Day Pickup
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#DFDFE8]">
              All metallic, chrome, and foil balloons plus fresh flowers remain
              yours. Structural frames, sequin panels, brass rings, cake
              plinths, and rented neon signs include 24-hour usage and a
              complimentary 15-minute pickup the following day.
            </p>
          </section>
        </div>

        {/* Section 4: On-Time Arrival Guarantee */}
        <section
          className="scroll-mt-24 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 sm:p-8 space-y-3"
          id="on-time-guarantee"
        >
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-[#F3DE8A]" />
            <h2 className="font-display text-2xl font-semibold text-[#F9F8F8]">
              100% On-Time Arrival Guarantee
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#DFDFE8]">
            Your decorator team arrives inside your chosen 2-hour window and
            finishes installation cleanly before your guests arrive. If our
            stylist is ever delayed past your booked window due to an
            operational lapse on our side, we automatically credit{" "}
            <strong className="text-[#F3DE8A] font-mono">₹500</strong> instant
            cashback to your booking.
          </p>
        </section>

        {/* Section 5: Privacy & Terms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section
            className="scroll-mt-24 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-3"
            id="privacy"
          >
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#F3DE8A]" />
              <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                Privacy Policy
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#DFDFE8]">
              We collect only your name, contact number, and venue address to
              dispatch your decorator crew and share arrival updates via
              WhatsApp. We never sell customer contact details or publish room
              photos without your explicit consent.
            </p>
          </section>

          <section
            className="scroll-mt-24 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-3"
            id="terms"
          >
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#F3DE8A]" />
              <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                Terms of Service
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#DFDFE8]">
              Customers ensure clear wall space (minimum 8ft × 8ft for shimmer
              setups), society gate entry approval where required, and access to
              one standard power socket for neon or fairy lighting. All listed
              package prices are inclusive of materials and styling labour.
            </p>
          </section>
        </div>

        {/* Concierge CTA Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
              Still have a question about your venue or slot?
            </h2>
            <p className="mt-1 text-sm text-[#B5B6CA]">
              Speak directly with our Delhi NCR styling desk from 8:00 AM to
              11:00 PM IST.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B] whitespace-nowrap"
              href="https://wa.me/919810000000?text=Hi%20Himnts!%20I%20have%20a%20question%20about%20a%20celebration%20setup."
              rel="noopener noreferrer"
              target="_blank"
            >
              <MessageCircle className="h-4 w-4" />
              <span>WhatsApp Us</span>
            </a>
            <a
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#F9F8F8] hover:border-[#F3DE8A]/60 whitespace-nowrap tabular-nums"
              href="tel:+919810000000"
            >
              <Phone className="h-4 w-4 text-[#F3DE8A]" />
              <span>+91 98100 00000</span>
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
