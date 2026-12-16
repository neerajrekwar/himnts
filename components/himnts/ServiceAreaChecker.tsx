"use client";

import { CheckCircle2, LocateFixed, Search, XCircle } from "lucide-react";

import { usePincodeCheck } from "@/lib/use-pincode-check";

export function ServiceAreaChecker() {
  const {
    pincode,
    setPincode,
    verifyPincode,
    detectLocation,
    detectingLocation,
    locationError,
    detectedArea,
    status,
  } = usePincodeCheck();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void verifyPincode();
  };

  return (
    <div className="border border-[#111111] bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
          LIVE PINCODE AVAILABILITY CHECKER
        </p>
        <button
          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] hover:text-[#FF4D00] cursor-pointer disabled:opacity-50"
          disabled={detectingLocation}
          type="button"
          onClick={() => void detectLocation()}
        >
          <LocateFixed className="h-3.5 w-3.5 text-[#FF4D00]" />
          <span>
            {detectingLocation ? "DETECTING LOCATION..." : "AUTO-DETECT PINCODE"}
          </span>
        </button>
      </div>

      <form className="flex flex-col sm:flex-row gap-3" onSubmit={handleSubmit}>
        <input
          aria-label="Enter 6-digit Delhi NCR pincode"
          className="h-12 flex-1 rounded-none border border-[#111111] bg-[#F9F9F8] px-4 font-mono text-base font-bold tracking-[0.2em] text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
          inputMode="numeric"
          maxLength={6}
          placeholder="110075"
          type="text"
          value={pincode}
          onChange={(e) =>
            setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
        />
        <button
          className="inline-flex h-12 items-center justify-center gap-2 rounded-none bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          disabled={status.state === "checking"}
          type="submit"
        >
          <Search className="h-4 w-4" />
          <span>{status.state === "checking" ? "CHECKING..." : "CHECK COVERAGE"}</span>
        </button>
      </form>

      {locationError && (
        <p className="font-mono text-xs font-bold text-[#FF4D00]" role="alert">
          {locationError}
        </p>
      )}

      {(status.state === "available" || status.state === "unavailable") && (
        <div
          className={`border p-4 font-mono text-xs space-y-1.5 ${
            status.state === "available"
              ? "border-[#111111] bg-[#F9F9F8] text-[#111111]"
              : "border-[#FF4D00] bg-[#FF4D00]/10 text-[#111111]"
          }`}
          role="status"
        >
          <div className="flex items-center gap-2 font-bold uppercase">
            {status.state === "available" ? (
              <CheckCircle2 className="h-4 w-4 text-[#FF4D00] shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 text-[#FF4D00] shrink-0" />
            )}
            <span>
              {status.state === "available"
                ? `${status.zoneName} · ${status.expressSla}`
                : status.message || `Pincode ${pincode} is outside instant dispatch.`}
            </span>
          </div>
          {status.state === "available" && (
            <p className="text-zinc-700">
              City: {status.city}
              {detectedArea ? ` · Area: ${detectedArea}` : ""} · Delivery Fee:{" "}
              {status.deliveryFee === 0 ? "FREE" : `₹${status.deliveryFee}`} ·{" "}
              {status.isSameDayAvailable
                ? "Same-day express dispatch eligible"
                : "Next-day scheduled dispatch"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
