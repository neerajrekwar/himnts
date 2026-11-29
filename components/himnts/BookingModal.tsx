"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@heroui/react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Sparkles,
  X,
} from "lucide-react";

import {
  ARRIVAL_SLOTS,
  BOOKING_ADDONS,
  TRENDING_PACKAGES,
  formatINR,
  type DecorPackage,
  type TrackedOrder,
} from "@/data/himnts-catalog";

interface BookingModalProps {
  isOpen: boolean;
  initialPackage: DecorPackage | null;
  selectedCity: string;
  initialArea: string;
  onClose: () => void;
  onBookingConfirmed: (order: TrackedOrder) => void;
  onTrackCreatedOrder: (orderId: string) => void;
}

function createOrderId(): string {
  const suffix = String(Date.now()).slice(-4);
  return `HMT-${suffix}`;
}

export function BookingModal({
  isOpen,
  initialPackage,
  selectedCity,
  initialArea,
  onClose,
  onBookingConfirmed,
  onTrackCreatedOrder,
}: BookingModalProps) {
  const activePkg = initialPackage ?? TRENDING_PACKAGES[0];
  const [selectedPkgId, setSelectedPkgId] = useState(activePkg.id);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState(initialArea || `${selectedCity}, 110075`);
  const [date, setDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [slot, setSlot] = useState<string>(ARRIVAL_SLOTS[3]);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<TrackedOrder | null>(
    null
  );

  if (!isOpen) return null;

  const currentPkg =
    TRENDING_PACKAGES.find(
      (p) => p.id === (initialPackage ? initialPackage.id : selectedPkgId)
    ) ?? TRENDING_PACKAGES[0];

  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const addon = BOOKING_ADDONS.find((a) => a.id === id);
    return sum + (addon?.price ?? 0);
  }, 0);

  const totalPrice = currentPkg.price + addonsTotal;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^\+?[\d\s-]{8,15}$/.test(phone.trim())) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!area.trim()) {
      setError("Please enter your pincode or neighborhood.");
      return;
    }
    setError("");

    const orderId = createOrderId();
    const newOrder: TrackedOrder = {
      id: orderId,
      packageTitle: currentPkg.title,
      customerName: customerName.trim(),
      area: area.trim(),
      date,
      slot,
      total: totalPrice,
      statusStep: 1,
    };

    onBookingConfirmed(newOrder);
    setConfirmedOrder(newOrder);
  };

  const handleResetAndClose = () => {
    setConfirmedOrder(null);
    setError("");
    onClose();
  };

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
    >
      <div className="relative my-auto w-full max-w-2xl rounded-2xl border border-[#7E7F9A]/40 bg-[#272838] text-[#F9F8F8] shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-[#7E7F9A]/25 bg-[#323347]/55 px-6 py-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#F3DE8A]">
              90-Minute Express Setup · {selectedCity}
            </p>
            <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
              {confirmedOrder ? "Booking Confirmed" : "Configure & Book Setup"}
            </h2>
          </div>
          <button
            aria-label="Close booking dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/40 bg-[#272838] text-[#DFDFE8] hover:text-[#F3DE8A] cursor-pointer"
            type="button"
            onClick={handleResetAndClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-4 rounded-xl border border-[#F3DE8A]/40 bg-[#323347]/70 p-4">
              <CheckCircle2 className="h-6 w-6 text-[#F3DE8A] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F9F8F8]">
                  Your Himnts decorator slot is locked!
                </p>
                <p className="text-xs text-[#DFDFE8]">
                  Reference ID:{" "}
                  <span className="font-mono font-semibold text-[#F3DE8A]">
                    {confirmedOrder.id}
                  </span>{" "}
                  — Our stylist will message you on WhatsApp 45 minutes before
                  arrival.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[#7E7F9A]/30 bg-[#323347]/45 p-5 text-sm">
              <div>
                <p className="text-xs text-[#B5B6CA]">Selected Setup</p>
                <p className="font-medium text-[#F9F8F8] mt-0.5">
                  {confirmedOrder.packageTitle}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#B5B6CA]">Arrival Window</p>
                <p className="font-medium text-[#F9F8F8] mt-0.5 tabular-nums">
                  {confirmedOrder.date} · {confirmedOrder.slot}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#B5B6CA]">Service Location</p>
                <p className="font-medium text-[#F9F8F8] mt-0.5">
                  {confirmedOrder.area}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#B5B6CA]">
                  Total Payable (Zero Hidden Fees)
                </p>
                <p className="font-mono text-base font-semibold text-[#F3DE8A] mt-0.5 tabular-nums">
                  {formatINR(confirmedOrder.total)}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                className="h-11 flex-1 rounded-lg bg-[#F3DE8A] font-semibold text-[#272838] hover:bg-[#F7E8A8]"
                onPress={() => {
                  const id = confirmedOrder.id;
                  setConfirmedOrder(null);
                  onTrackCreatedOrder(id);
                }}
              >
                Track Order {confirmedOrder.id}
              </Button>
              <Button
                className="h-11 flex-1 rounded-lg border border-[#7E7F9A]/45 bg-[#323347]/60 text-[#F9F8F8] hover:bg-[#7E7F9A]/30"
                variant="outline"
                onPress={handleResetAndClose}
              >
                Continue Browsing
              </Button>
            </div>
          </div>
        ) : (
          <form
            className="p-6 space-y-5 max-h-[80vh] overflow-y-auto"
            onSubmit={handleSubmit}
          >
            {/* Package Preview */}
            <div className="flex flex-col sm:flex-row gap-4 rounded-xl border border-[#7E7F9A]/30 bg-[#323347]/55 p-3.5">
              <div className="relative h-28 sm:h-24 sm:w-32 shrink-0 overflow-hidden rounded-lg">
                <Image
                  alt={currentPkg.imageAlt}
                  className="object-cover"
                  fill
                  referrerPolicy="no-referrer"
                  src={currentPkg.image}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              </div>
              <div className="flex-1 min-w-0">
                {!initialPackage ? (
                  <label className="block">
                    <span className="text-xs text-[#DFDFE8]">Choose Setup</span>
                    <select
                      className="mt-1 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#272838] px-3 py-2 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                      value={selectedPkgId}
                      onChange={(e) => setSelectedPkgId(e.target.value)}
                    >
                      {TRENDING_PACKAGES.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.title} ({formatINR(pkg.price)})
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <>
                    <p className="text-xs text-[#B5B6CA]">
                      {currentPkg.occasion} · {currentPkg.duration} setup
                    </p>
                    <h3 className="text-base font-semibold text-[#F9F8F8] truncate">
                      {currentPkg.title}
                    </h3>
                  </>
                )}
                <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-lg font-semibold text-[#F3DE8A]">
                    {formatINR(currentPkg.price)}
                  </span>
                  <span className="text-xs text-[#B5B6CA] line-through">
                    {formatINR(currentPkg.mrp)}
                  </span>
                </div>
              </div>
            </div>

            {/* Step 02: Personalize Add-Ons */}
            <div>
              <div className="flex items-center gap-2 mb-2.5">
                <Sparkles className="h-4 w-4 text-[#F3DE8A]" />
                <span className="text-xs font-semibold tracking-wide text-[#F9F8F8]">
                  Optional Personalizations
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BOOKING_ADDONS.map((addon) => {
                  const active = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? "border-[#F3DE8A] bg-[#EB9486]/20 text-[#F9F8F8]"
                          : "border-[#7E7F9A]/30 bg-[#323347]/45 text-[#DFDFE8] hover:border-[#7E7F9A]/70"
                      }`}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            active
                              ? "border-[#F3DE8A] bg-[#F3DE8A] text-[#272838]"
                              : "border-[#7E7F9A]/60"
                          }`}
                        >
                          {active && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="font-medium">{addon.label}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#F3DE8A] shrink-0">
                        +{formatINR(addon.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Customer & Slot Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Full Name
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/35 px-3 text-sm text-[#F9F8F8] placeholder:text-[#B5B6CA] focus:border-[#F3DE8A] focus:outline-none"
                  placeholder="e.g., Riya Sharma"
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  WhatsApp / Phone Number
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/35 px-3 text-sm text-[#F9F8F8] placeholder:text-[#B5B6CA] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                  placeholder="+91 98100 12345"
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#DFDFE8]">
                  <Calendar className="h-3.5 w-3.5 text-[#F3DE8A]" />
                  Event Date
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/35 px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  required
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#DFDFE8]">
                  <Clock className="h-3.5 w-3.5 text-[#F3DE8A]" />
                  2-Hour Arrival Window
                </span>
                <select
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/35 px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                >
                  {ARRIVAL_SLOTS.map((s) => (
                    <option key={s} value={s} className="bg-[#272838]">
                      {s}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="flex items-center gap-1.5 text-xs font-medium text-[#DFDFE8]">
                <MapPin className="h-3.5 w-3.5 text-[#F3DE8A]" />
                Neighborhood & Pincode
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/35 px-3 text-sm text-[#F9F8F8] placeholder:text-[#B5B6CA] focus:border-[#F3DE8A] focus:outline-none"
                placeholder="Dwarka Sector 12, 110075"
                required
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </label>

            {error && (
              <p className="rounded-lg border border-[#7E7F9A]/45 bg-[#EB9486]/15 px-3 py-2 text-xs text-[#F9F8F8]">
                {error}
              </p>
            )}

            {/* Footer Total + Submit */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#7E7F9A]/25 pt-4">
              <div>
                <p className="text-xs text-[#B5B6CA]">
                  All-inclusive total (pay after setup or online)
                </p>
                <p className="font-mono text-2xl font-bold text-[#F3DE8A] tabular-nums">
                  {formatINR(totalPrice)}
                </p>
              </div>
              <Button
                className="h-11 rounded-lg bg-[#F3DE8A] px-6 text-sm font-semibold text-[#272838] hover:bg-[#F7E8A8]"
                type="submit"
              >
                Confirm Booking Slot
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
