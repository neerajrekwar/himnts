"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  HardHat,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import type {
  WorkerDecorationService,
  WorkerPublicProfile,
} from "@/lib/admin-types";

const TIME_SLOTS = [
  "11 AM – 1 PM",
  "2 PM – 4 PM",
  "5 PM – 7 PM",
  "8 PM – 10 PM",
];

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function WorkerServiceProfileClient({
  worker,
}: {
  worker: WorkerPublicProfile;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedService, setSelectedService] =
    useState<WorkerDecorationService | null>(worker.services[0] || null);

  // Direct worker booking form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [eventDate, setEventDate] = useState("2026-12-20");
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [pincode, setPincode] = useState("110075");
  const [area, setArea] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderId: string;
    packageTitle: string;
    eventDate: string;
    timeSlot: string;
    totalAmount: number;
  } | null>(null);

  const categories = Array.from(
    new Set(worker.services.map((s) => s.category).filter(Boolean))
  );

  const visibleServices = worker.services.filter((s) =>
    selectedCategory === "ALL" ? true : s.category === selectedCategory
  );

  const handleSelectForBooking = (svc: WorkerDecorationService) => {
    setSelectedService(svc);
    setConfirmedOrder(null);
    setError("");
    const el = document.getElementById("direct-worker-booking");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleBookWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      setError("Please select one of this decorator's services first.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/workers/${encodeURIComponent(worker.slug)}/book`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            serviceId: selectedService.id,
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            eventDate,
            timeSlot,
            pincode,
            area: area.trim(),
            notes: notes.trim(),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to confirm worker booking.");
        return;
      }
      setConfirmedOrder({
        orderId: data.booking.orderId,
        packageTitle: data.booking.packageTitle,
        eventDate: data.booking.eventDate,
        timeSlot: data.booking.timeSlot,
        totalAmount: data.booking.totalAmount,
      });
      setCustomerName("");
      setCustomerPhone("");
      setArea("");
      setNotes("");
    } catch {
      setError("Network error while locking slot. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      {/* Top Breadcrumb Bar */}
      <div className="border-b border-[#111111] bg-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase tracking-wider">
        <Link
          className="inline-flex items-center gap-1.5 text-[#111111] hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          href="/workers"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>ALL DECORATION PROFESSIONALS</span>
        </Link>
        <span className="text-zinc-500">
          WORKER PROFILE {"//"} /WORKERS/{worker.slug.toUpperCase()}
        </span>
      </div>

      {/* 1. HERO SPECIFICATION MATRIX (12-COL ASYMMETRIC) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left 7 Columns: Professional Identity */}
        <div className="lg:col-span-7 p-6 sm:p-10 lg:border-r border-[#111111] flex flex-col justify-between gap-8 bg-[#F9F9F8]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <span className="bg-[#111111] text-white px-2.5 py-1 inline-flex items-center gap-1.5">
                <HardHat className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span>VERIFIED DECORATOR</span>
              </span>
              <span className="border border-[#111111] bg-white px-2.5 py-1 text-[#FF4D00]">
                CREW: {worker.crewName}
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              {worker.name}
            </h1>

            <p className="max-w-xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Dedicated decoration services crafted and executed on-site by{" "}
              <strong className="text-[#111111]">{worker.crewName}</strong>.
              Every booking on this page dispatches directly to this
              professional&apos;s crew queue with fixed upfront pricing and
              residue-free wall mounting.
            </p>
          </div>

          {/* Professional Telemetry Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#111111] bg-[#111111] gap-[1px] font-mono text-xs uppercase">
            <div className="bg-white p-3.5 space-y-1">
              <span className="text-[10px] text-zinc-500 block">SERVICES</span>
              <span className="text-lg font-bold tabular-nums text-[#111111]">
                {worker.services.length}
              </span>
            </div>
            <div className="bg-white p-3.5 space-y-1">
              <span className="text-[10px] text-zinc-500 block">
                ACTIVE QUEUE
              </span>
              <span className="text-lg font-bold tabular-nums text-[#FF4D00]">
                {worker.activeJobs}
              </span>
            </div>
            <div className="bg-white p-3.5 space-y-1">
              <span className="text-[10px] text-zinc-500 block">COMPLETED</span>
              <span className="text-lg font-bold tabular-nums text-[#111111]">
                {Math.max(12, worker.completedJobs + 12)}+
              </span>
            </div>
            <div className="bg-white p-3.5 space-y-1">
              <span className="text-[10px] text-zinc-500 block">SLA</span>
              <span className="text-lg font-bold text-[#111111]">90 MIN</span>
            </div>
          </div>
        </div>

        {/* Right 5 Columns: Crew Capabilities & Service Zones */}
        <div className="lg:col-span-5 bg-white flex flex-col justify-between border-t lg:border-t-0 border-[#111111]">
          <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>DECORATION SPECIALIST DOSSIER</span>
            <ShieldCheck className="h-4 w-4 text-[#FF4D00]" />
          </div>

          <div className="divide-y divide-[#111111] flex-1">
            <div className="p-5 space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                <Wrench className="h-3 w-3 text-[#FF4D00]" />
                <span>CORE DECORATION SPECIALTY</span>
              </p>
              <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                {worker.specialty}
              </p>
            </div>

            <div className="p-5 space-y-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-[#FF4D00]" />
                <span>ACTIVE SERVICE ZONES (DELHI NCR)</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {worker.zones.map((zone) => (
                  <span
                    key={zone}
                    className="border border-[#111111] bg-[#F9F9F8] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#111111]"
                  >
                    {zone}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-5 space-y-1.5">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-[#FF4D00]" />
                <span>EXECUTION GUARANTEE</span>
              </p>
              <p className="text-xs text-zinc-700 leading-relaxed">
                Direct crew assignment with QR-verified on-site check-in,
                wall-safe 3M adhesives, and balance payment only after handover
                inspection.
              </p>
            </div>
          </div>

          <a
            className="flex w-full items-center justify-between bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="#direct-worker-booking"
          >
            <span>BOOK {worker.crewName.toUpperCase()} DIRECTLY</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* 2. EXCLUSIVE WORKER SERVICES MATRIX */}
      <section aria-label="Worker exclusive decoration services">
        <div className="border-b border-[#111111] bg-white flex overflow-x-auto divide-x divide-[#111111]">
          <button
            className={`px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
              selectedCategory === "ALL"
                ? "bg-[#111111] text-white"
                : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
            }`}
            type="button"
            onClick={() => setSelectedCategory("ALL")}
          >
            ALL BY {worker.name.split(" ")[0].toUpperCase()} (
            {worker.services.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
                selectedCategory === cat
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
              }`}
              type="button"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {visibleServices.length === 0 ? (
          <div className="border-b border-[#111111] bg-white p-12 text-center space-y-3">
            <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
              [NO SERVICES PUBLISHED BY THIS DECORATOR YET]
            </p>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              This worker professional can publish their exclusive decoration
              services anytime from the Worker Dispatch Dashboard (/wks).
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#111111] bg-[#111111] gap-[1px]">
            {visibleServices.map((svc) => {
              const isSelected = selectedService?.id === svc.id;
              return (
                <article
                  key={svc.id}
                  className="bg-white flex flex-col justify-between group"
                >
                  <div>
                    {/* Spec Header */}
                    <div className="border-b border-[#111111] px-4 py-2.5 flex items-center justify-between gap-2 font-mono text-xs font-bold uppercase tracking-wider bg-[#F9F9F8]">
                      <span>SKU: {svc.sku}</span>
                      <span className="inline-flex items-center gap-1 text-zinc-600">
                        <Clock className="h-3 w-3 text-[#FF4D00]" />
                        {svc.setupDuration}
                      </span>
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase">
                        <span className="bg-[#111111] text-white px-2 py-0.5">
                          {svc.category}
                        </span>
                        {svc.sameDayAvailable && (
                          <span className="text-[#FF4D00]">
                            90-MIN SAME DAY
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <h2 className="text-xl font-black uppercase tracking-tight leading-tight text-[#111111]">
                          {svc.title}
                        </h2>
                        <p className="text-xs text-zinc-600 leading-relaxed">
                          {svc.description}
                        </p>
                      </div>

                      <div className="border border-[#111111] bg-[#F9F9F8] p-3 space-y-1.5">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                          TECHNICAL INCLUSIONS ({svc.spaceRequired})
                        </p>
                        <ul className="space-y-1 font-mono text-[11px] text-[#111111]">
                          {svc.inclusions.map((inc) => (
                            <li key={inc}>• {inc}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Price & Book Footer */}
                  <div className="border-t border-[#111111] grid grid-cols-2 divide-x divide-[#111111]">
                    <div className="px-4 py-3.5 flex items-baseline gap-2 bg-white tabular-nums">
                      <span className="font-mono text-lg font-bold text-[#111111]">
                        {formatINR(svc.price)}
                      </span>
                      <del className="font-mono text-xs text-zinc-400">
                        {formatINR(svc.mrp)}
                      </del>
                    </div>
                    <button
                      className={`px-3 py-3.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#111111] text-white"
                          : "bg-[#F9F9F8] text-[#111111] hover:bg-[#FF4D00] hover:text-white"
                      }`}
                      type="button"
                      onClick={() => handleSelectForBooking(svc)}
                    >
                      {isSelected ? "SELECTED ✓" : "SELECT SERVICE +"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. DIRECT-TO-WORKER BOOKING MATRIX */}
      <section
        className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111] bg-white"
        id="direct-worker-booking"
      >
        <div className="lg:col-span-5 p-6 sm:p-10 lg:border-r border-[#111111] bg-[#F9F9F8] flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.DISPATCH {"//"} DIRECT CREW RESERVATION]
            </p>
            <h2 className="text-3xl font-black uppercase tracking-tight leading-none text-[#111111]">
              LOCK {worker.crewName.toUpperCase()} FOR YOUR EVENT.
            </h2>
            <p className="text-sm text-zinc-700 leading-relaxed">
              Your reservation goes straight into{" "}
              <strong className="text-[#111111]">{worker.name}</strong>&apos;s
              live dispatch queue. Upon arrival, the decorator scans your order
              QR code to verify handover and begin installation.
            </p>
          </div>

          {selectedService && (
            <div className="border-2 border-[#111111] bg-white p-5 space-y-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF4D00]">
                SELECTED SERVICE SPEC // {selectedService.sku}
              </p>
              <p className="text-lg font-black uppercase tracking-tight text-[#111111]">
                {selectedService.title}
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-[#111111] font-mono text-xs uppercase tabular-nums">
                <span className="text-zinc-600">
                  SETUP: {selectedService.setupDuration}
                </span>
                <span className="text-base font-bold text-[#111111]">
                  {formatINR(selectedService.price)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10">
          {confirmedOrder ? (
            <div className="border-2 border-[#111111] bg-[#F9F9F8] p-6 sm:p-8 space-y-5">
              <div className="inline-flex items-center gap-2 bg-[#111111] text-white px-3 py-1.5 font-mono text-xs font-bold uppercase">
                <Check className="h-4 w-4 text-[#FF4D00]" />
                <span>CREW SLOT LOCKED // DIRECT DISPATCH</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-tight">
                ORDER {confirmedOrder.orderId} ASSIGNED TO{" "}
                {worker.crewName.toUpperCase()}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#111111] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#111111] font-mono text-xs uppercase">
                <div className="p-3.5">
                  <span className="text-zinc-500 block text-[10px]">
                    DECORATION
                  </span>
                  <span className="font-bold">{confirmedOrder.packageTitle}</span>
                </div>
                <div className="p-3.5">
                  <span className="text-zinc-500 block text-[10px]">
                    ARRIVAL WINDOW
                  </span>
                  <span className="font-bold">
                    {confirmedOrder.eventDate} · {confirmedOrder.timeSlot}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-zinc-500 block text-[10px]">
                    PAY AFTER SETUP
                  </span>
                  <span className="font-bold text-[#FF4D00]">
                    {formatINR(confirmedOrder.totalAmount)}
                  </span>
                </div>
              </div>
              <button
                className="bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF4D00] transition-colors cursor-pointer"
                type="button"
                onClick={() => setConfirmedOrder(null)}
              >
                BOOK ANOTHER DECORATION SERVICE →
              </button>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleBookWorker}>
              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                  htmlFor="worker-svc-select"
                >
                  DECORATION SERVICE BY {worker.crewName.toUpperCase()}
                </label>
                <select
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="worker-svc-select"
                  value={selectedService?.id || ""}
                  onChange={(e) => {
                    const found =
                      worker.services.find((s) => s.id === e.target.value) ||
                      null;
                    setSelectedService(found);
                  }}
                >
                  {worker.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.sku} — {s.title} ({formatINR(s.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-cust-name"
                  >
                    YOUR FULL NAME
                  </label>
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-cust-name"
                    placeholder="Priya Sharma"
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-cust-phone"
                  >
                    MOBILE NUMBER (10 DIGITS)
                  </label>
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-cust-phone"
                    placeholder="+91 98100 00000"
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-event-date"
                  >
                    EVENT DATE
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                    <input
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-9 pr-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="wk-event-date"
                      required
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-slot"
                  >
                    ARRIVAL SLOT
                  </label>
                  <select
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-slot"
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-pincode"
                  >
                    PINCODE (6 DIGITS)
                  </label>
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-pincode"
                    maxLength={6}
                    placeholder="110075"
                    required
                    type="text"
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-area"
                  >
                    VENUE LOCALITY / APARTMENT
                  </label>
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-area"
                    placeholder="Dwarka Sector 12, Tower B"
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                </div>
                <div>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="wk-notes"
                  >
                    CUSTOM COLOR / BALLOON NOTES
                  </label>
                  <input
                    className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-notes"
                    placeholder="e.g. Foil digits 25, rose-gold palette"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <p
                  className="border border-[#FF4D00] bg-[#FF4D00]/10 px-4 py-2.5 font-mono text-xs font-bold text-[#FF4D00]"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <button
                className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                disabled={submitting || worker.services.length === 0}
                type="submit"
              >
                <span>
                  {submitting
                    ? "DISPATCHING TO WORKER CREW..."
                    : `CONFIRM BOOKING WITH ${worker.crewName.toUpperCase()}`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
