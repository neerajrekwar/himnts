"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";

import type { Booking } from "@/types/booking";

const PACKAGES = [
  "ROSE GOLD CHROME ARCH (₹2,499)",
  "CANDLELIGHT CANOPY SUITE (₹2,999)",
  "PASTEL CLOUD WELCOME BABY (₹3,499)",
  "MARIGOLD BRASS HALDI RING (₹5,499)",
  "CUSTOM NEON & BACKDROP STUDIO (₹6,499)",
];

export default function BookingForm() {
  const [form, setForm] = useState<Booking>({
    name: "",
    email: "",
    date: "",
    time: "",
    packageName: PACKAGES[0],
  });
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`DISPATCH QUEUED // REFERENCE ID: ${data.id}`);
        setForm({
          name: "",
          email: "",
          date: "",
          time: "",
          packageName: PACKAGES[0],
        });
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

        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
          <label className="block p-5">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              03 // EVENT DATE
            </span>
            <input
              className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 py-2.5 font-mono text-xs text-[#111111] tabular-nums focus:bg-white focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              required
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
          <label className="block p-5">
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-1.5">
              04 // ARRIVAL TIME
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
