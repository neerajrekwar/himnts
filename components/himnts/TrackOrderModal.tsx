"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Search,
  Truck,
  X,
} from "lucide-react";

import { formatINR, type TrackedOrder } from "@/data/himnts-catalog";

interface TrackOrderModalProps {
  isOpen: boolean;
  initialOrderId?: string;
  orders: Record<string, TrackedOrder>;
  onClose: () => void;
}

const TIMELINE_STEPS = [
  { step: 1, label: "Slot Confirmed", icon: CheckCircle2 },
  { step: 2, label: "Decor Materials Packed", icon: PackageCheck },
  { step: 3, label: "Decorator En Route", icon: Truck },
  { step: 4, label: "Room Styled & Ready", icon: Clock },
] as const;

export function TrackOrderModal({
  isOpen,
  initialOrderId = "",
  orders,
  onClose,
}: TrackOrderModalProps) {
  const [query, setQuery] = useState(initialOrderId || "HMT-4821");
  const [searchedId, setSearchedId] = useState(initialOrderId || "HMT-4821");

  if (!isOpen) return null;

  const activeOrder = orders[searchedId.trim().toUpperCase()] ?? null;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedId(query.trim().toUpperCase());
  };

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#7E7F9A]/40 bg-[#272838] text-[#F9F8F8] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#7E7F9A]/25 bg-[#323347]/55 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#F3DE8A]">
              Live Setup Status
            </p>
            <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
              Track Your Himnts Order
            </h2>
          </div>
          <button
            aria-label="Close order tracker"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/40 bg-[#272838] text-[#DFDFE8] hover:text-[#F3DE8A] cursor-pointer"
            type="button"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <form className="flex gap-2" onSubmit={handleLookup}>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B5B6CA]" />
              <input
                className="h-10 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/35 pl-9 pr-3 font-mono text-sm uppercase text-[#F9F8F8] placeholder:text-[#B5B6CA] focus:border-[#F3DE8A] focus:outline-none"
                placeholder="Enter Reference ID (e.g., HMT-4821)"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <Button
              className="h-10 rounded-lg bg-[#F3DE8A] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F7E8A8]"
              type="submit"
            >
              Check
            </Button>
          </form>

          {activeOrder ? (
            <div className="space-y-5 rounded-xl border border-[#7E7F9A]/30 bg-[#323347]/50 p-5">
              <div className="flex items-start justify-between gap-4 border-b border-[#7E7F9A]/25 pb-4">
                <div>
                  <p className="font-mono text-xs text-[#F3DE8A]">
                    {activeOrder.id}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-[#F9F8F8]">
                    {activeOrder.packageTitle}
                  </h3>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#B5B6CA]">
                    <MapPin className="h-3.5 w-3.5 text-[#F3DE8A]" />
                    {activeOrder.area}
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-xs text-[#B5B6CA]">{activeOrder.date}</p>
                  <p className="text-sm font-semibold text-[#F3DE8A] mt-0.5">
                    {formatINR(activeOrder.total)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {TIMELINE_STEPS.map(({ step, label, icon: Icon }) => {
                  const completed = step <= activeOrder.statusStep;
                  return (
                    <div key={step} className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full border ${
                          completed
                            ? "border-[#F3DE8A] bg-[#EB9486] text-[#272838]"
                            : "border-[#7E7F9A]/35 bg-[#272838] text-[#B5B6CA]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span
                        className={`text-sm ${
                          completed
                            ? "font-medium text-[#F9F8F8]"
                            : "text-[#B5B6CA]"
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-[#B5B6CA] border-t border-[#7E7F9A]/25 pt-3">
                Scheduled arrival window:{" "}
                <span className="text-[#F9F8F8] font-medium tabular-nums">
                  {activeOrder.slot}
                </span>
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#7E7F9A]/30 bg-[#323347]/50 p-5 text-center space-y-2">
              <p className="text-sm font-medium text-[#F9F8F8]">
                No booking found for &ldquo;{searchedId}&rdquo;
              </p>
              <p className="text-xs text-[#B5B6CA]">
                Try sample order{" "}
                <button
                  className="font-mono text-[#F3DE8A] underline underline-offset-4 cursor-pointer"
                  type="button"
                  onClick={() => {
                    setQuery("HMT-4821");
                    setSearchedId("HMT-4821");
                  }}
                >
                  HMT-4821
                </button>{" "}
                or book a new setup to generate your live reference ID.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
