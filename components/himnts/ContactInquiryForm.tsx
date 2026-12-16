"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";

const EVENT_TYPES = [
  "Birthday & Milestone",
  "Wedding / Haldi / Mehendi",
  "Anniversary & Proposal",
  "Baby Shower / Welcome Baby",
  "Corporate / Store Inauguration",
  "Custom Neon / Bespoke",
] as const;

export function ContactInquiryForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [eventType, setEventType] = useState<string>(EVENT_TYPES[0]);
  const [eventDate, setEventDate] = useState("");
  const [pincode, setPincode] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [referenceId, setReferenceId] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const digits = phone.replace(/\D/g, "");
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (digits.length < 10 || digits.length > 15) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (pincode.trim() && pincode.replace(/\D/g, "").length !== 6) {
      setError("Please enter a valid 6-digit Delhi NCR pincode.");
      return;
    }
    if (message.trim().length < 10) {
      setError("Please share brief venue or decoration details (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          eventType,
          eventDate,
          pincode: pincode.replace(/\D/g, "").slice(0, 6),
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        referenceId?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Unable to submit inquiry.");
        return;
      }

      setReferenceId(data.referenceId || "");
      setSuccessMsg(
        data.message ||
          "Inquiry logged with our Dwarka styling desk."
      );
      setName("");
      setPhone("");
      setEmail("");
      setEventDate("");
      setPincode("");
      setMessage("");
    } catch {
      setError("Network error while sending inquiry. Please try WhatsApp dispatch.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successMsg) {
    return (
      <div className="space-y-5">
        <div className="border border-[#111111] bg-[#F9F9F8] p-6 space-y-3">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            <CheckCircle2 className="h-4 w-4" />
            <span>INQUIRY RECEIVED {referenceId ? `· ${referenceId}` : ""}</span>
          </div>
          <p className="text-sm text-[#111111] leading-relaxed">{successMsg}</p>
        </div>

        <button
          className="inline-flex items-center gap-2 rounded-none border border-[#111111] bg-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
          type="button"
          onClick={() => {
            setSuccessMsg("");
            setReferenceId("");
          }}
        >
          <span>SUBMIT ANOTHER INQUIRY</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
            htmlFor="contact-name"
          >
            YOUR NAME <span className="text-[#FF4D00]">*</span>
          </label>
          <input
            className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            id="contact-name"
            placeholder="Riya Malhotra"
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
            htmlFor="contact-phone"
          >
            MOBILE / WHATSAPP NUMBER <span className="text-[#FF4D00]">*</span>
          </label>
          <input
            className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            id="contact-phone"
            inputMode="tel"
            placeholder="+91 98112 44210"
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
            htmlFor="contact-email"
          >
            EMAIL ADDRESS (OPTIONAL)
          </label>
          <input
            className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            id="contact-email"
            placeholder="you@example.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
            htmlFor="contact-event-type"
          >
            CELEBRATION TYPE <span className="text-[#FF4D00]">*</span>
          </label>
          <select
            className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            id="contact-event-type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
          >
            {EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
            htmlFor="contact-date"
          >
            TARGET EVENT DATE
          </label>
          <input
            className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            id="contact-date"
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
        </div>

        <div>
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
            htmlFor="contact-pincode"
          >
            VENUE PINCODE (6 DIGITS)
          </label>
          <input
            className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3.5 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
            id="contact-pincode"
            inputMode="numeric"
            maxLength={6}
            placeholder="110075"
            type="text"
            value={pincode}
            onChange={(e) =>
              setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
          />
        </div>
      </div>

      <div>
        <label
          className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1.5"
          htmlFor="contact-message"
        >
          VENUE DETAILS &amp; COLOR / CUSTOM NEON BRIEF{" "}
          <span className="text-[#FF4D00]">*</span>
        </label>
        <textarea
          className="min-h-[120px] w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3.5 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
          id="contact-message"
          placeholder="Tell us wall width, preferred theme, custom neon text, or society entry slot..."
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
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
        disabled={submitting}
        type="submit"
      >
        <span>
          {submitting
            ? "SENDING INQUIRY TO STUDIO..."
            : "SEND VENUE INQUIRY TO STYLING DESK"}
        </span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}
