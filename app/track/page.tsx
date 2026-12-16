"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Phone, Search, Truck } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { formatINR } from "@/data/himnts-catalog";

interface TrackedBookingPayload {
  orderId: string;
  packageTitle: string;
  categoryName: string;
  eventDate: string;
  timeSlot: string;
  area: string;
  pincode: string;
  status: string;
  assignedStylist: string;
  paymentStatus: string;
  totalAmount: number;
  paidAmount: number | null;
  createdAt: string;
}

const WORKFLOW_STAGES = [
  "Confirmed",
  "Stylist Assigned",
  "In Progress",
  "Completed",
] as const;

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<TrackedBookingPayload | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBooking(null);

    const cleanedId = orderId.trim().toUpperCase();
    const cleanedPhone = phone.replace(/\D/g, "");
    if (cleanedId.length < 4) {
      setError("Enter your booking Order ID (for example: HMT-4821).");
      return;
    }
    if (cleanedPhone.length < 4) {
      setError("Enter at least the last 4 digits of the booking mobile number.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/bookings/track?orderId=${encodeURIComponent(cleanedId)}&phone=${encodeURIComponent(cleanedPhone)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        booking?: TrackedBookingPayload;
        error?: string;
      };
      if (!res.ok || !data.booking) {
        setError(data.error || "Booking not found.");
        return;
      }
      setBooking(data.booking);
    } catch {
      setError("Network error while looking up booking status.");
    } finally {
      setLoading(false);
    }
  };

  const activeStageIndex = booking
    ? booking.status === "Pickup Pending"
      ? 3
      : WORKFLOW_STAGES.indexOf(
          booking.status as (typeof WORKFLOW_STAGES)[number]
        )
    : -1;

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left Lookup Form */}
        <section className="lg:col-span-5 p-6 sm:p-10 lg:border-r border-b lg:border-b-0 border-[#111111] flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              DISPATCH TELEMETRY · ORDER TRACKER
            </p>
            <h1 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              TRACK YOUR
              <br />
              DECOR CREW.
            </h1>
            <p className="text-sm text-zinc-700 leading-relaxed">
              Check real-time stylist assignment, arrival time window, and setup
              completion using your Order ID and booking mobile number.
            </p>
          </div>

          <form className="border border-[#111111] bg-white p-6 space-y-4" onSubmit={handleLookup}>
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                htmlFor="track-order-id"
              >
                ORDER ID <span className="text-[#FF4D00]">*</span>
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm font-bold uppercase text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="track-order-id"
                  placeholder="HMT-4821"
                  required
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
                htmlFor="track-phone"
              >
                BOOKING PHONE OR LAST 4 DIGITS{" "}
                <span className="text-[#FF4D00]">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                  id="track-phone"
                  inputMode="tel"
                  placeholder="4210 or +91 98112 44210"
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <p
                className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2.5 font-mono text-xs font-bold text-[#FF4D00]"
                role="alert"
              >
                {error}
              </p>
            )}

            <button
              className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
              disabled={loading}
              type="submit"
            >
              <span>
                {loading ? "LOCATING DISPATCH..." : "CHECK LIVE DISPATCH STATUS"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="font-mono text-xs text-zinc-600 flex flex-wrap items-center justify-between gap-2">
            <span>SIGNED-IN CUSTOMER?</span>
            <Link
              className="font-bold text-[#111111] hover:text-[#FF4D00] underline underline-offset-4"
              href="/login"
            >
              OPEN CUSTOMER PORTAL →
            </Link>
          </div>
        </section>

        {/* Right Result Display */}
        <section className="lg:col-span-7 bg-white flex flex-col">
          <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>LIVE BOOKING RECORD</span>
            <Truck className="h-4 w-4 text-[#FF4D00]" />
          </div>

          {!booking ? (
            <div className="p-8 sm:p-12 my-auto space-y-4 max-w-lg">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                READY FOR LOOKUP
              </p>
              <h2 className="text-2xl font-bold uppercase tracking-tight text-[#111111]">
                ENTER YOUR ORDER ID TO VIEW STYLIST CREW &amp; ARRIVAL WINDOW.
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                For customer privacy, booking tracking verifies both your Order
                ID and the phone number registered on the booking.
              </p>
            </div>
          ) : (
            <div className="p-6 sm:p-10 space-y-6">
              <div className="border-b border-[#111111] pb-5 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                    ORDER {booking.orderId} · {booking.categoryName}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111111]">
                    {booking.packageTitle}
                  </h2>
                </div>
                <div className="border border-[#111111] bg-[#111111] text-white px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider">
                  STATUS: {booking.status}
                </div>
              </div>

              {/* Stage Progress Grid */}
              {booking.status === "Cancelled" ? (
                <div className="border border-[#FF4D00] bg-[#FF4D00]/10 p-4 font-mono text-xs font-bold uppercase text-[#FF4D00]">
                  THIS BOOKING HAS BEEN CANCELLED. CONTACT SUPPORT FOR REFUND OR REBOOKING DETAILS.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                  {WORKFLOW_STAGES.map((stage, idx) => {
                    const reached = activeStageIndex >= idx;
                    return (
                      <div
                        key={stage}
                        className={`p-3.5 font-mono text-xs uppercase space-y-1 ${
                          reached
                            ? "bg-[#111111] text-white"
                            : "bg-[#F9F9F8] text-zinc-500"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span>0{idx + 1}</span>
                          {reached && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#FF4D00]" />
                          )}
                        </div>
                        <p className="font-bold tracking-wider">{stage}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111] font-mono text-xs">
                <div className="p-4 space-y-1">
                  <span className="text-zinc-500 uppercase block">
                    SCHEDULED DATE &amp; SLOT
                  </span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {booking.eventDate} · {booking.timeSlot}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <span className="text-zinc-500 uppercase block">
                    ASSIGNED DECOR CREW
                  </span>
                  <span className="font-bold text-[#111111]">
                    {booking.assignedStylist}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111] font-mono text-xs">
                <div className="p-4 space-y-1">
                  <span className="text-zinc-500 uppercase block">
                    VENUE ZONE &amp; PINCODE
                  </span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {booking.area || "Delhi NCR"} ({booking.pincode})
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <span className="text-zinc-500 uppercase block">
                    PAYMENT SUMMARY
                  </span>
                  <span className="font-bold text-[#111111] tabular-nums">
                    {formatINR(booking.totalAmount)} · {booking.paymentStatus}
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
