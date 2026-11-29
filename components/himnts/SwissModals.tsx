"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  LocateFixed,
  Search,
  X,
} from "lucide-react";

import {
  ARRIVAL_SLOTS,
  BOOKING_ADDONS,
  SWISS_CATALOG,
  formatINR,
  type SwissSetupSpec,
  type TrackedOrder,
} from "@/data/himnts-catalog";
import {
  EMERGENCY_BOOKING_FEE,
  EMERGENCY_TIME_PRESETS,
  getAvailableSlotsForDate,
  getDefaultScheduledDate,
  getIstDateString,
  getMinBookingDate,
  validateBookingSchedule,
} from "@/lib/booking-slots";
import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import type { RazorpayPaymentMode } from "@/lib/razorpay";
import { runRazorpayBookingCheckout } from "@/lib/razorpay-client";
import { usePincodeCheck } from "@/lib/use-pincode-check";

interface SwissBookingModalProps {
  isOpen: boolean;
  initialSetup: SwissSetupSpec | null;
  initialPincode: string;
  onClose: () => void;
  onBookingConfirmed: (order: TrackedOrder) => void;
  onOpenTrack: (orderId: string) => void;
}

const ADVANCE_AMOUNT = 499;

export function SwissBookingModal({
  isOpen,
  initialSetup,
  initialPincode,
  onClose,
  onBookingConfirmed,
  onOpenTrack,
}: SwissBookingModalProps) {
  const { user } = useRoleAuth();
  const defaultSetup = initialSetup ?? SWISS_CATALOG[0];
  const [selectedSetupId, setSelectedSetupId] = useState(defaultSetup.id);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState(() => user?.name || "");
  const [phone, setPhone] = useState(() => user?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(() => user?.email || "");
  const {
    pincode,
    setPincode,
    verifyPincode,
    detectLocation,
    detectingLocation,
    locationError,
    detectedArea,
    status: pincodeStatus,
  } = usePincodeCheck(initialPincode);
  const [address, setAddress] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [paymentMode, setPaymentMode] = useState<RazorpayPaymentMode>("advance");
  const [eventDate, setEventDate] = useState(() => getDefaultScheduledDate());
  const [slot, setSlot] = useState<string>(ARRIVAL_SLOTS[0]);
  const [isEmergency, setIsEmergency] = useState(false);
  const [customEmergencyTime, setCustomEmergencyTime] = useState<string>(
    EMERGENCY_TIME_PRESETS[0]
  );
  const [submitting, setSubmitting] = useState(false);
  const [paymentId, setPaymentId] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState<TrackedOrder | null>(null);

  if (!isOpen) return null;

  const activeSetup =
    SWISS_CATALOG.find(
      (item) => item.id === (initialSetup ? initialSetup.id : selectedSetupId)
    ) ?? SWISS_CATALOG[0];

  const availableSlots = getAvailableSlotsForDate(ARRIVAL_SLOTS, eventDate);
  const activeSlot = availableSlots.includes(slot)
    ? slot
    : (availableSlots[0] ?? "");
  const minBookingDate = getMinBookingDate(ARRIVAL_SLOTS, isEmergency);

  const addonsTotal = selectedAddons.reduce((sum, id) => {
    const found = BOOKING_ADDONS.find((a) => a.id === id);
    return sum + (found?.price ?? 0);
  }, 0);

  const emergencyFee = isEmergency ? EMERGENCY_BOOKING_FEE : 0;
  const deliveryFee = pincodeStatus.deliveryFee;
  const totalPrice = activeSetup.price + addonsTotal + emergencyFee + deliveryFee;
  const payableNow =
    paymentMode === "advance"
      ? Math.min(ADVANCE_AMOUNT, totalPrice)
      : totalPrice;
  const balanceAtHandover = Math.max(0, totalPrice - payableNow);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || customerName.trim().length < 2) {
      setError("ERR_01 // ENTER CUSTOMER FULL NAME.");
      return;
    }
    if (!/^\+?[\d\s-]{8,15}$/.test(phone.trim())) {
      setError("ERR_02 // ENTER VALID 10-DIGIT WHATSAPP OR PHONE NUMBER.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setError("ERR_03 // ENTER VALID EMAIL ADDRESS FOR PAYMENT RECEIPT.");
      return;
    }
    if (pincodeStatus.state !== "available") {
      setError(
        pincodeStatus.state === "checking"
          ? "VERIFYING PINCODE AVAILABILITY AGAINST ADMIN SERVICE AREAS..."
          : `ERR_04 // ${pincodeStatus.message.toUpperCase()}`
      );
      return;
    }
    if (!address.trim() || address.trim().length < 3) {
      setError("ERR_05 // ENTER STREET / APARTMENT ADDRESS.");
      return;
    }

    const scheduleCheck = validateBookingSchedule({
      slots: ARRIVAL_SLOTS,
      eventDate,
      selectedSlot: activeSlot,
      isEmergency,
      customEmergencyTime,
    });
    if (!scheduleCheck.ok) {
      setError(`ERR_06 // ${scheduleCheck.error.toUpperCase()}`);
      return;
    }
    setError("");
    setSubmitting(true);

    const checkoutResult = await runRazorpayBookingCheckout({
      description: `${activeSetup.title} (${paymentMode === "full" ? "Full Payment" : "₹499 Advance Lock"})`,
      payload: {
        packageId: activeSetup.packageSlug || activeSetup.id,
        customerName: customerName.trim(),
        customerPhone: phone.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        pincode: pincode.trim(),
        area: address.trim(),
        eventDate,
        timeSlot: activeSlot,
        isEmergency,
        customTime: customEmergencyTime,
        addonIds: selectedAddons,
        couponCode:
          paymentMode === "full"
            ? couponCode.trim().toUpperCase() || undefined
            : undefined,
        paymentMode,
      },
    });

    setSubmitting(false);
    if (!checkoutResult.ok) {
      setError(`PAYMENT // ${checkoutResult.error.toUpperCase()}`);
      return;
    }

    const saved = checkoutResult.booking;
    const order: TrackedOrder = {
      id: saved.orderId,
      packageTitle: saved.packageTitle,
      customerName: saved.customerName,
      area: `${saved.area}, ${saved.pincode}`,
      date: saved.eventDate,
      slot: saved.timeSlot,
      total: saved.totalAmount,
      statusStep: 1,
    };

    setPaymentId(saved.razorpayPaymentId || "");
    onBookingConfirmed(order);
    setConfirmed(order);
  };

  const handleClose = () => {
    setConfirmed(null);
    setError("");
    onClose();
  };

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/75 p-4 overflow-y-auto"
      role="dialog"
    >
      <div className="my-auto w-full max-w-2xl rounded-none border-2 border-[#111111] bg-[#F9F9F8] text-[#111111] shadow-none">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white">
          <div className="px-5 py-3.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4D00]">
              {confirmed ? "[DISPATCH CONFIRMED]" : `[SKU: ${activeSetup.sku} // SLOT CONFIGURATOR]`}
            </p>
            <h2 className="mt-0.5 text-base sm:text-lg font-bold uppercase tracking-tight">
              {confirmed ? "SETUP SLOT LOCKED" : "CONFIGURE & LOCK ARRIVAL WINDOW"}
            </h2>
          </div>
          <button
            aria-label="Close booking configurator"
            className="flex h-full min-h-[64px] w-16 items-center justify-center border-l border-zinc-800 bg-[#111111] text-white hover:bg-[#FF4D00] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
            type="button"
            onClick={handleClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="divide-y divide-[#111111]">
            <div className="bg-white p-6 space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                REFERENCE ID: {confirmed.id}
                {paymentId ? ` · RAZORPAY ID: ${paymentId}` : ""}
              </p>
              <p className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                DECORATOR DISPATCH QUEUED FOR {confirmed.date}
              </p>
              <p className="font-mono text-xs text-zinc-600 uppercase">
                PAID VIA RAZORPAY: {formatINR(payableNow)} · BALANCE AT HANDOVER: {formatINR(balanceAtHandover)} (UPI/CARD)
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111] bg-[#F9F9F8]">
              <div className="p-5 space-y-1">
                <p className="font-mono text-[11px] uppercase text-zinc-500">SETUP</p>
                <p className="font-bold uppercase text-sm">{confirmed.packageTitle}</p>
                <p className="font-mono text-xs text-zinc-600 pt-2">{confirmed.area}</p>
              </div>
              <div className="p-5 space-y-1">
                <p className="font-mono text-[11px] uppercase text-zinc-500">ARRIVAL WINDOW</p>
                <p className="font-mono text-sm font-bold tabular-nums">{confirmed.slot}</p>
                <p className="font-mono text-lg font-bold text-[#111111] pt-2 tabular-nums">
                  TOTAL: {formatINR(confirmed.total)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
              <button
                className="py-4 px-5 bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                type="button"
                onClick={() => {
                  const id = confirmed.id;
                  setConfirmed(null);
                  onOpenTrack(id);
                }}
              >
                TRACK DISPATCH {confirmed.id} →
              </button>
              <button
                className="py-4 px-5 bg-white text-[#111111] font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                type="button"
                onClick={handleClose}
              >
                RETURN TO CATALOG
              </button>
            </div>
          </div>
        ) : (
          <form
            className="max-h-[82vh] overflow-y-auto divide-y divide-[#111111]"
            onSubmit={handleSubmit}
          >
            {/* Setup Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-12 bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
              <div className="sm:col-span-4 relative aspect-[4/3] sm:aspect-auto sm:min-h-[120px] bg-[#111111] overflow-hidden">
                <Image
                  alt={activeSetup.imageAlt}
                  className="object-cover"
                  fill
                  referrerPolicy="no-referrer"
                  src={activeSetup.image}
                  unoptimized={typeof activeSetup.image === "string"}
                />
                <span className="absolute bottom-0 left-0 bg-[#111111] px-2 py-1 font-mono text-[10px] font-bold uppercase text-white">
                  {activeSetup.setupTime}
                </span>
              </div>
              <div className="sm:col-span-8 p-4 flex flex-col justify-between gap-3">
                {!initialSetup ? (
                  <label className="block">
                    <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500 mb-1">
                      SELECT SETUP SKU
                    </span>
                    <select
                      className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 py-2 font-mono text-xs font-bold uppercase text-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                      value={selectedSetupId}
                      onChange={(e) => setSelectedSetupId(e.target.value)}
                    >
                      {SWISS_CATALOG.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.sku} — {item.title} ({formatINR(item.price)})
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase text-zinc-500">
                        {activeSetup.sku} · {activeSetup.occasion}
                      </span>
                      <Link
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-[#FF4D00] hover:underline"
                        href={`/package/${activeSetup.packageSlug}`}
                      >
                        FULL SPEC SHEET
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                    <h3 className="mt-1 text-base font-bold uppercase tracking-tight text-[#111111]">
                      {activeSetup.title}
                    </h3>
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-3 font-mono tabular-nums">
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-bold text-[#111111]">
                      {formatINR(activeSetup.price)}
                    </span>
                    <del className="text-xs text-zinc-400">
                      {formatINR(activeSetup.mrp)}
                    </del>
                  </div>
                  <span className="text-[11px] font-bold uppercase text-zinc-600">
                    ADVANCE: ₹499
                  </span>
                </div>
              </div>
            </div>

            {/* Add-Ons Matrix */}
            <div className="bg-[#F9F9F8]">
              <div className="border-b border-[#111111] px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                OPTIONAL MODULES (CLICK TO TOGGLE)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-[#111111]">
                {BOOKING_ADDONS.map((addon, idx) => {
                  const active = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 text-left font-mono text-xs uppercase transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00] ${
                        idx % 2 === 0 ? "sm:border-r sm:border-[#111111]" : ""
                      } ${idx < 2 ? "sm:border-b sm:border-[#111111]" : ""} ${
                        active
                          ? "bg-[#111111] text-white"
                          : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                      }`}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                            active
                              ? "border-[#FF4D00] bg-[#FF4D00] text-white"
                              : "border-[#111111] bg-white"
                          }`}
                        >
                          {active && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span className="truncate font-semibold">{addon.label}</span>
                      </span>
                      <span
                        className={`shrink-0 font-bold tabular-nums ${
                          active ? "text-[#FF4D00]" : "text-[#111111]"
                        }`}
                      >
                        +{formatINR(addon.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Schedule Mode Banner (Base Tomorrow + Emergency Option) */}
            {user && (
              <div className="bg-white px-4 py-2.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
                <span className="text-[#FF4D00] mr-1.5">●</span>
                AUTO-FILLED FROM ACCOUNT: {user.name} ({user.email})
              </div>
            )}
            <div className="bg-[#F9F9F8] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[11px] uppercase">
                <span className="font-bold text-[#111111]">
                  {isEmergency
                    ? `EMERGENCY CUSTOM DISPATCH (+${formatINR(EMERGENCY_BOOKING_FEE)})`
                    : "STANDARD SLOTS (STARTS TOMORROW · PAST SLOTS HIDDEN TODAY)"}
                </span>
              </div>
              <button
                aria-pressed={isEmergency}
                className={`px-3 py-1.5 border border-[#111111] font-mono text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                  isEmergency
                    ? "bg-[#FF4D00] text-white"
                    : "bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
                }`}
                type="button"
                onClick={() => {
                  const next = !isEmergency;
                  setIsEmergency(next);
                  setError("");
                  if (next) {
                    setEventDate(getIstDateString(0));
                  } else if (
                    eventDate < getMinBookingDate(ARRIVAL_SLOTS, false)
                  ) {
                    setEventDate(getDefaultScheduledDate());
                  }
                }}
              >
                {isEmergency
                  ? "USE STANDARD SLOTS"
                  : `EMERGENCY BOOKING (+${formatINR(EMERGENCY_BOOKING_FEE)})`}
              </button>
            </div>

            {/* Dispatch Form Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 bg-white divide-y sm:divide-y-0 divide-[#111111]">
              <label className="block p-4 sm:border-r sm:border-b border-[#111111]">
                <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                  CUSTOMER NAME *
                </span>
                <input
                  className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  placeholder="RIYA SHARMA"
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </label>

              <label className="block p-4 sm:border-b border-[#111111]">
                <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                  WHATSAPP / PHONE *
                </span>
                <input
                  className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] placeholder:text-zinc-400 tabular-nums focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  placeholder="+91 98100 12345"
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>

              <label className="block p-4 sm:border-r sm:border-b border-[#111111]">
                <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                  EVENT DATE *
                </span>
                <input
                  className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] tabular-nums focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  min={minBookingDate}
                  required
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </label>

              <div className="block p-4 sm:border-b border-[#111111]">
                {isEmergency ? (
                  <label className="block">
                    <span className="block font-mono text-[11px] font-bold uppercase text-[#FF4D00]">
                      CUSTOM EMERGENCY ARRIVAL TIME (+{formatINR(EMERGENCY_BOOKING_FEE)}) *
                    </span>
                    <input
                      className="mt-1.5 w-full rounded-none border border-[#FF4D00] bg-white px-3 py-2 font-mono text-xs text-[#111111] focus:outline-none"
                      placeholder="e.g. ASAP (90 mins) or 3:30 PM"
                      required
                      type="text"
                      value={customEmergencyTime}
                      onChange={(e) => setCustomEmergencyTime(e.target.value)}
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {EMERGENCY_TIME_PRESETS.slice(0, 2).map((preset) => (
                        <button
                          key={preset}
                          className={`px-2 py-1 border border-[#111111] font-mono text-[10px] uppercase cursor-pointer ${
                            customEmergencyTime === preset
                              ? "bg-[#111111] text-white"
                              : "bg-[#F9F9F8] text-[#111111]"
                          }`}
                          type="button"
                          onClick={() => setCustomEmergencyTime(preset)}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </label>
                ) : (
                  <label className="block">
                    <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                      2-HOUR ARRIVAL WINDOW *
                    </span>
                    {availableSlots.length === 0 ? (
                      <button
                        className="mt-1.5 w-full rounded-none border border-[#FF4D00] bg-[#FF4D00]/10 px-3 py-2 font-mono text-[11px] font-bold uppercase text-[#FF4D00] cursor-pointer text-left"
                        type="button"
                        onClick={() => setIsEmergency(true)}
                      >
                        NO SLOTS LEFT TODAY · SWITCH TO EMERGENCY (+{formatINR(EMERGENCY_BOOKING_FEE)}) →
                      </button>
                    ) : (
                      <select
                        className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                        value={activeSlot}
                        onChange={(e) => setSlot(e.target.value)}
                      >
                        {availableSlots.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                )}
              </div>

              <div className="p-4 sm:border-r sm:border-b border-[#111111] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block" htmlFor="swiss-modal-pincode">
                    <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                      01. DELIVERY PINCODE (ADMIN VERIFIED) *
                    </span>
                  </label>
                  <button
                    className="inline-flex items-center gap-1 border border-[#111111] bg-[#F9F9F8] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    disabled={detectingLocation}
                    type="button"
                    onClick={() => {
                      setError("");
                      void detectLocation().then((loc) => {
                        if (loc?.area) {
                          setAddress((prev) => prev || loc.area);
                        }
                      });
                    }}
                  >
                    <LocateFixed className="h-3 w-3 text-[#FF4D00]" />
                    <span>{detectingLocation ? "DETECTING..." : "AUTO DETECT"}</span>
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    className="w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] tabular-nums placeholder:text-zinc-400 focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    id="swiss-modal-pincode"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="ENTER 6-DIGIT PINCODE"
                    required
                    type="text"
                    value={pincode}
                    onChange={(e) =>
                      setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                  />
                  <button
                    className="shrink-0 border border-[#111111] bg-[#111111] px-3 font-mono text-[10px] font-bold uppercase text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer disabled:opacity-50"
                    disabled={pincodeStatus.state === "checking"}
                    type="button"
                    onClick={() => void verifyPincode()}
                  >
                    {pincodeStatus.state === "checking"
                      ? "..."
                      : pincodeStatus.state === "available"
                        ? "OK"
                        : "VERIFY"}
                  </button>
                </div>
                {locationError && (
                  <p className="font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                    {locationError}
                  </p>
                )}
                {pincodeStatus.state === "available" ? (
                  <p className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                    <span className="text-[#FF4D00]">✓</span>{" "}
                    {pincodeStatus.message}
                  </p>
                ) : pincodeStatus.state === "unavailable" ? (
                  <div className="space-y-1.5">
                    <p className="font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                      {pincodeStatus.message}
                    </p>
                    {pincodeStatus.activeZones.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {pincodeStatus.activeZones.slice(0, 3).map((z) => (
                          <button
                            key={z.zoneName}
                            className="border border-[#111111] bg-[#F9F9F8] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                            type="button"
                            onClick={() => {
                              if (z.pincodes[0]) setPincode(z.pincodes[0]);
                            }}
                          >
                            {z.zoneName}: {z.pincodes[0]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="font-mono text-[10px] uppercase text-zinc-500">
                    {pincodeStatus.message}
                  </p>
                )}
              </div>

              <label className="block p-4 sm:border-b border-[#111111]">
                <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                  FLAT / LOCALITY ADDRESS *
                </span>
                <input
                  className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  placeholder={detectedArea || "SECTOR 12, DWARKA"}
                  required
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>

              <label className="block p-4 sm:border-r border-[#111111]">
                <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                  EMAIL (RECEIPT &amp; TRACKING) *
                </span>
                <input
                  className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
              </label>

              <label className="block p-4">
                <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                  COUPON CODE (PAY FULL ONLY)
                </span>
                <input
                  className="mt-1.5 w-full rounded-none border border-[#D4D4D8] bg-[#F9F9F8] px-3 py-2 font-mono text-xs uppercase text-[#111111] placeholder:text-zinc-400 focus:border-[#111111] focus-visible:outline-2 focus-visible:outline-[#FF4D00] disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={paymentMode !== "full"}
                  placeholder={
                    paymentMode === "full"
                      ? "ENTER CODE (E.G. WELCOME15)"
                      : "FULL PAY ONLY"
                  }
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                />
              </label>
            </div>

            {/* Razorpay Payment Mode Selector */}
            <div className="bg-white p-4 space-y-2">
              <span className="block font-mono text-[11px] font-bold uppercase text-zinc-500">
                RAZORPAY PAYMENT MODE *
              </span>
              <div className="grid grid-cols-2 border border-[#111111] divide-x divide-[#111111]">
                <button
                  aria-pressed={paymentMode === "advance"}
                  className={`py-2.5 px-3 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                    paymentMode === "advance"
                      ? "bg-[#111111] text-white"
                      : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                  }`}
                  type="button"
                  onClick={() => {
                    setPaymentMode("advance");
                    setCouponCode("");
                  }}
                >
                  ₹499 ADVANCE LOCK
                </button>
                <button
                  aria-pressed={paymentMode === "full"}
                  className={`py-2.5 px-3 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                    paymentMode === "full"
                      ? "bg-[#111111] text-white"
                      : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                  }`}
                  type="button"
                  onClick={() => setPaymentMode("full")}
                >
                  PAY FULL ({formatINR(totalPrice)})
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-[#111111] px-5 py-3 font-mono text-xs font-bold uppercase text-[#FF4D00]">
                {error}
              </div>
            )}

            {/* Total & Submit Block */}
            <div className="grid grid-cols-1 sm:grid-cols-12 divide-y sm:divide-y-0 sm:divide-x divide-[#111111] bg-[#F9F9F8]">
              <div className="sm:col-span-6 px-5 py-4 font-mono tabular-nums">
                <p className="text-[11px] uppercase text-zinc-600">
                  TOTAL: <strong className="text-[#111111]">{formatINR(totalPrice)}</strong>
                  {deliveryFee > 0 ? ` (INCL. ₹${deliveryFee} ZONE FEE)` : ""} · BALANCE AT HANDOVER: {formatINR(balanceAtHandover)}
                </p>
                <p className="mt-0.5 text-sm font-bold uppercase text-[#111111]">
                  PAY VIA RAZORPAY: {formatINR(payableNow)}
                </p>
              </div>
              <button
                className="sm:col-span-6 flex items-center justify-center gap-2 bg-[#FF4D00] px-6 py-4 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                disabled={submitting}
                type="submit"
              >
                <span>
                  {submitting
                    ? "OPENING RAZORPAY..."
                    : `PAY ${formatINR(payableNow)} & BOOK`}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

interface SwissTrackModalProps {
  isOpen: boolean;
  initialOrderId: string;
  orders: Record<string, TrackedOrder>;
  onClose: () => void;
}

const TRACK_STAGES = [
  { step: 1, code: "01", label: "SLOT LOCKED & CONFIRMED" },
  { step: 2, code: "02", label: "MATERIALS & BALLOONS PACKED" },
  { step: 3, code: "03", label: "DECORATOR DISPATCHED EN ROUTE" },
  { step: 4, code: "04", label: "INSTALLATION COMPLETE & HANDOVER" },
] as const;

export function SwissTrackModal({
  isOpen,
  initialOrderId,
  orders,
  onClose,
}: SwissTrackModalProps) {
  const [query, setQuery] = useState(initialOrderId || "HMT-4821");
  const [activeId, setActiveId] = useState(initialOrderId || "HMT-4821");

  if (!isOpen) return null;

  const order = orders[activeId.trim().toUpperCase()] ?? null;

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveId(query.trim().toUpperCase());
  };

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/75 p-4"
      role="dialog"
    >
      <div className="w-full max-w-lg rounded-none border-2 border-[#111111] bg-[#F9F9F8] text-[#111111] shadow-none">
        <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white">
          <div className="px-5 py-3.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#FF4D00]">
              [DELHI NCR // LIVE DISPATCH TELEMETRY]
            </p>
            <h2 className="mt-0.5 text-base font-bold uppercase tracking-tight">
              TRACK SETUP ORDER
            </h2>
          </div>
          <button
            aria-label="Close order tracker"
            className="flex h-full min-h-[60px] w-14 items-center justify-center border-l border-zinc-800 bg-[#111111] text-white hover:bg-[#FF4D00] transition-colors cursor-pointer"
            type="button"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          className="flex border-b border-[#111111] bg-white"
          onSubmit={handleLookup}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              aria-label="Enter order reference ID"
              className="h-12 w-full rounded-none bg-white pl-11 pr-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] placeholder:text-zinc-400 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
              placeholder="ORDER ID (E.G. HMT-4821)"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            className="border-l border-[#111111] bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer"
            type="submit"
          >
            QUERY
          </button>
        </form>

        {order ? (
          <div className="divide-y divide-[#111111]">
            <div className="grid grid-cols-2 divide-x divide-[#111111] bg-white">
              <div className="p-4">
                <p className="font-mono text-[11px] uppercase text-zinc-500">
                  {order.id}
                </p>
                <p className="mt-0.5 text-sm font-bold uppercase text-[#111111]">
                  {order.packageTitle}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase text-zinc-600">
                  {order.area}
                </p>
              </div>
              <div className="p-4 font-mono tabular-nums">
                <p className="text-[11px] uppercase text-zinc-500">
                  {order.date} · {order.slot}
                </p>
                <p className="mt-2 text-lg font-bold text-[#111111]">
                  {formatINR(order.total)}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[#D4D4D8] bg-[#F9F9F8]">
              {TRACK_STAGES.map((stage) => {
                const done = stage.step <= order.statusStep;
                return (
                  <div
                    key={stage.step}
                    className="flex items-center justify-between px-5 py-3 font-mono text-xs"
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center border text-[10px] font-bold ${
                          done
                            ? "border-[#FF4D00] bg-[#FF4D00] text-white"
                            : "border-[#111111] bg-white text-zinc-400"
                        }`}
                      >
                        {stage.code}
                      </span>
                      <span
                        className={
                          done
                            ? "font-bold text-[#111111]"
                            : "text-zinc-500"
                        }
                      >
                        {stage.label}
                      </span>
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase ${
                        done ? "text-[#FF4D00]" : "text-zinc-400"
                      }`}
                    >
                      {done ? "COMPLETE" : "PENDING"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 text-center space-y-2 bg-white">
            <p className="font-mono text-xs font-bold uppercase text-[#111111]">
              NO DISPATCH RECORD FOUND FOR &ldquo;{activeId}&rdquo;
            </p>
            <button
              className="font-mono text-xs font-bold uppercase text-[#FF4D00] underline cursor-pointer"
              type="button"
              onClick={() => {
                setQuery("HMT-4821");
                setActiveId("HMT-4821");
              }}
            >
              LOAD SAMPLE ORDER HMT-4821
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
