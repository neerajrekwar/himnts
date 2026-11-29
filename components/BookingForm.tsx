"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

import type { Booking } from "@/types/booking";
import {
  EMERGENCY_BOOKING_FEE,
  getDefaultScheduledDate,
  getIstDateString,
  isTimeStringUpcomingForDate,
} from "@/lib/booking-slots";

const PACKAGES = [
  "ROSE GOLD CHROME ARCH (₹2,499)",
  "CANDLELIGHT CANOPY SUITE (₹2,999)",
  "PASTEL CLOUD WELCOME BABY (₹3,499)",
  "MARIGOLD BRASS HALDI RING (₹5,499)",
  "CUSTOM NEON & BACKDROP STUDIO (₹6,499)",
];

export default function BookingForm() {
  const [form, setForm] = useState<Booking>(() => ({
    name: "",
    email: "",
    date: getDefaultScheduledDate(),
    time: "14:00",
    packageName: PACKAGES[0],
  }));
  const [isEmergency, setIsEmergency] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const todayStr = getIstDateString(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (!isEmergency && !isTimeStringUpcomingForDate(form.time, form.date)) {
      setIsError(true);
      setMessage(
        `SELECTED TIME HAS ALREADY PASSED FOR TODAY. PICK A FUTURE TIME OR ENABLE EMERGENCY PRIORITY (+₹${EMERGENCY_BOOKING_FEE}).`
      );
      return;
    }

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          isEmergency,
          emergencyFee: isEmergency ? EMERGENCY_BOOKING_FEE : 0,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`DISPATCH QUEUED // REFERENCE ID: ${data.id}`);
        setForm({
          name: "",
          email: "",
          date: getDefaultScheduledDate(),
          time: "14:00",
          packageName: PACKAGES[0],
        });
        setIsEmergency(false);
      } else {
        setIsError(true);
        setMessage(data.error || "UNABLE TO QUEUE BOOKING.");
      }
    } catch {
      setIsError(true);
      setMessage("NETWORK ERROR // UNABLE TO SUBMIT BOOKING.");
    }
  };

  return (
    <div className="w-full max-w-xl border border-[#111111] bg-white rounded-none shadow-none">
      <div className="border-b border-[#111111] bg-[#111111] px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white flex items-center justify-between">
        <span>DIRECT OFFER DISPATCH FORM</span>
        <span className="text-[#FF4D00]">NCR // EXPRESS</span>
      </div>

      <form className="divide-y divide-[#111111]" onSubmit={handleSubmit}>
        <label className="block p-5">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            01 // FULL NAME
          </span>
          <input
            className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 py-2.5 font-mono text-xs uppercase text-[#111111] focus:bg-white focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            placeholder="ENTER FULL NAME"
            required
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>

        <label className="block p-5">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            02 // EMAIL ADDRESS
          </span>
          <input
            className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 py-2.5 font-mono text-xs text-[#111111] focus:bg-white focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            placeholder="name@example.com"
            required
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>

        <div className="p-4 bg-[#F9F9F8] flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] font-bold uppercase text-zinc-600">
            {isEmergency
              ? `EMERGENCY PRIORITY (+₹${EMERGENCY_BOOKING_FEE})`
              : "STANDARD SCHEDULE (BASE STARTS TOMORROW)"}
          </span>
          <button
            aria-pressed={isEmergency}
            className={`px-2.5 py-1 border border-[#111111] font-mono text-[10px] font-bold uppercase cursor-pointer ${
              isEmergency
                ? "bg-[#FF4D00] text-white"
                : "bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
            }`}
            type="button"
            onClick={() => {
              const next = !isEmergency;
              setIsEmergency(next);
              if (next) {
                setForm((prev) => ({ ...prev, date: todayStr }));
              }
            }}
          >
            {isEmergency
              ? "STANDARD MODE"
              : `EMERGENCY (+₹${EMERGENCY_BOOKING_FEE})`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
          <label className="block p-5">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              03 // EVENT DATE
            </span>
            <input
              className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 py-2.5 font-mono text-xs text-[#111111] tabular-nums focus:bg-white focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              min={isEmergency ? todayStr : getDefaultScheduledDate()}
              required
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label className="block p-5">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              04 // {isEmergency ? "EMERGENCY ARRIVAL TIME" : "ARRIVAL TIME"}
            </span>
            <input
              className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 py-2.5 font-mono text-xs text-[#111111] tabular-nums focus:bg-white focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              required
              type="time"
              value={form.time}
              onChange={(e) => setForm({ ...form, time: e.target.value })}
            />
          </label>
        </div>

        <label className="block p-5">
          <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
            05 // SETUP PACKAGE
          </span>
          <select
            className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 py-2.5 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            value={form.packageName}
            onChange={(e) => setForm({ ...form, packageName: e.target.value })}
          >
            {PACKAGES.map((pkg) => (
              <option key={pkg} value={pkg}>
                {pkg}
              </option>
            ))}
          </select>
        </label>

        {message && (
          <div
            className={`px-5 py-3 font-mono text-xs font-bold uppercase ${
              isError ? "bg-[#111111] text-[#FF4D00]" : "bg-[#F9F9F8] text-[#111111]"
            }`}
          >
            {message}
          </div>
        )}

        <button
          className="flex w-full items-center justify-between rounded-none bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
          type="submit"
        >
          <span>SUBMIT BOOKING REQUEST</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
