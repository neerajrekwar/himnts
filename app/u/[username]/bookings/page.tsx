"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  LocateFixed,
  MapPin,
  RefreshCw,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import type { AdminBooking } from "@/lib/admin-types";
import {
  EMERGENCY_BOOKING_FEE,
  EMERGENCY_TIME_PRESETS,
  getAvailableSlotsForDate,
  getDefaultScheduledDate,
  getIstDateString,
  getMinBookingDate,
  validateBookingSchedule,
} from "@/lib/booking-slots";
import type { RazorpayPaymentMode } from "@/lib/razorpay";
import { runRazorpayBookingCheckout } from "@/lib/razorpay-client";
import { usePincodeCheck } from "@/lib/use-pincode-check";

interface UserPackageOption {
  id: string;
  title: string;
  categoryName: string;
  price: number;
  duration: string;
}

const TIME_SLOTS = [
  "11 AM – 1 PM",
  "2 PM – 4 PM",
  "5 PM – 7 PM",
  "8 PM – 10 PM",
];

export default function UserBookingsPage() {
  const { user, authFetch } = useRoleAuth();

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [packages, setPackages] = useState<UserPackageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedPkg, setSelectedPkg] = useState("rose-gold-sequin-arch");
  const [eventDate, setEventDate] = useState(() => getDefaultScheduledDate());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [isEmergency, setIsEmergency] = useState(false);
  const [customEmergencyTime, setCustomEmergencyTime] = useState<string>(
    EMERGENCY_TIME_PRESETS[0]
  );
  const {
    pincode,
    setPincode,
    verifyPincode,
    detectLocation,
    detectingLocation,
    locationError,
    detectedArea,
    status: pincodeStatus,
  } = usePincodeCheck("");
  const [area, setArea] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMode, setPaymentMode] =
    useState<RazorpayPaymentMode>("advance");
  const [creating, setCreating] = useState(false);
  const [createdBanner, setCreatedBanner] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    type: "cancel" | "delete";
  } | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/user/bookings");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load your bookings.");
        return;
      }
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      const pkgs = Array.isArray(data.activePackages)
        ? data.activePackages
        : [];
      setPackages(pkgs);
      if (pkgs.length > 0) {
        setSelectedPkg((prev) => prev || pkgs[0].id);
      }
    } catch {
      setError("Network error while loading your bookings.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    authFetch("/api/user/bookings")
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Failed to load your bookings.");
          return;
        }
        setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        const pkgs = Array.isArray(data.activePackages)
          ? data.activePackages
          : [];
        setPackages(pkgs);
        if (pkgs.length > 0) {
          setSelectedPkg((prev) => prev || pkgs[0].id);
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading your bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch]);

  const availableSlots = getAvailableSlotsForDate(TIME_SLOTS, eventDate);
  const activeSlot = availableSlots.includes(timeSlot)
    ? timeSlot
    : (availableSlots[0] ?? "");
  const minBookingDate = getMinBookingDate(TIME_SLOTS, isEmergency);
  const selectedPackageObj = packages.find((p) => p.id === selectedPkg);
  const deliveryFee = pincodeStatus.deliveryFee;
  const computedTotal =
    (selectedPackageObj?.price ?? 0) +
    (isEmergency ? EMERGENCY_BOOKING_FEE : 0) +
    deliveryFee;
  const payableNow =
    paymentMode === "advance"
      ? Math.min(499, computedTotal || 499)
      : computedTotal;

  const handleQuickBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatedBanner("");
    setError("");

    if (!user) return;
    if (pincodeStatus.state !== "available") {
      setError(
        pincodeStatus.state === "checking"
          ? "Verifying pincode serviceability with admin service areas..."
          : pincodeStatus.message ||
              "Please verify an active serviceable 6-digit pincode first."
      );
      return;
    }
    if (area.trim().length < 3) {
      setError("Please enter your complete locality / street address.");
      return;
    }

    const scheduleCheck = validateBookingSchedule({
      slots: TIME_SLOTS,
      eventDate,
      selectedSlot: activeSlot,
      isEmergency,
      customEmergencyTime,
    });
    if (!scheduleCheck.ok) {
      setError(scheduleCheck.error);
      return;
    }

    setCreating(true);
    try {
      const result = await runRazorpayBookingCheckout({
        description: `${selectedPackageObj?.title || "Decoration Setup"} (${paymentMode === "full" ? "Full Payment" : "₹499 Advance Lock"})`,
        payload: {
          packageId: selectedPkg,
          customerName: user.name,
          customerPhone: user.phone || "",
          customerEmail: user.email,
          pincode,
          area: area.trim(),
          eventDate,
          timeSlot: activeSlot,
          isEmergency,
          customTime: customEmergencyTime,
          couponCode:
            paymentMode === "full"
              ? couponCode.trim().toUpperCase() || undefined
              : undefined,
          notes,
          paymentMode,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCreatedBanner(
        `SLOT LOCKED // ORDER ${result.booking.orderId} (${result.booking.razorpayPaymentId || "PAID"}) CONFIRMED FOR ${result.booking.eventDate}`
      );
      setArea("");
      setCouponCode("");
      setNotes("");
      await loadBookings();
    } catch {
      setError("Network error while booking slot.");
    } finally {
      setCreating(false);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    setBusyId(bookingId);
    setError("");
    setCreatedBanner("");
    try {
      const res = await authFetch("/api/user/bookings", {
        method: "PATCH",
        body: JSON.stringify({ id: bookingId, action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to cancel booking.");
        return;
      }
      setConfirmAction(null);
      setCreatedBanner(
        `BOOKING ${data.item.orderId} MARKED CANCELLED.`
      );
      await loadBookings();
    } catch {
      setError("Network error while cancelling booking.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    setBusyId(bookingId);
    setError("");
    setCreatedBanner("");
    try {
      const res = await authFetch(
        `/api/user/bookings?id=${encodeURIComponent(bookingId)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to delete booking.");
        return;
      }
      setConfirmAction(null);
      setCreatedBanner("BOOKING REMOVED FROM YOUR HISTORY.");
      await loadBookings();
    } catch {
      setError("Network error while deleting booking.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
      {/* Left 8 Columns: Bookings Ledger */}
      <section className="lg:col-span-8 lg:border-r border-[#111111] flex flex-col">
        <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
          <span>MY CELEBRATION BOOKINGS ({bookings.length})</span>
          <button
            className="inline-flex items-center gap-1.5 text-[#FF4D00] hover:text-white cursor-pointer"
            type="button"
            onClick={() => void loadBookings()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>REFRESH</span>
          </button>
        </div>

        {error && (
          <div className="border-b border-[#FF4D00] bg-[#FF4D00]/10 px-6 py-3 font-mono text-xs font-bold text-[#FF4D00]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-10 font-mono text-xs uppercase tracking-wider text-zinc-500">
            LOADING BOOKING RECORDS...
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-10 bg-white border-b border-[#111111] space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [0 BOOKINGS MATCHED TO YOUR ACCOUNT]
            </p>
            <h2 className="text-2xl font-black uppercase tracking-tight">
              NO SCHEDULED DECORATIONS YET
            </h2>
            <p className="text-sm text-zinc-600 max-w-lg">
              Use the Express Slot Reservation form on the right or explore
              the full catalog to lock a 2-hour arrival window.
            </p>
            <Link
              className="inline-flex items-center gap-2 bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF4D00] transition-colors"
              href="/catalog"
            >
              <span>BROWSE FULL /CATALOG</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#111111] bg-white">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase">
                    <span className="bg-[#111111] text-white px-2 py-0.5">
                      {b.orderId}
                    </span>
                    <span className="border border-[#111111] px-2 py-0.5 text-[#FF4D00]">
                      {b.status}
                    </span>
                    <span className="text-zinc-500">{b.paymentStatus}</span>
                    {b.razorpayPaymentId && (
                      <span className="bg-[#F9F9F8] border border-zinc-300 px-2 py-0.5 text-[10px] text-zinc-700">
                        RZP: {b.razorpayPaymentId}
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-black uppercase tracking-tight text-[#111111]">
                    {b.packageTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-zinc-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#FF4D00]" />
                      {b.eventDate} · {b.timeSlot}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#FF4D00]" />
                      {b.area} ({b.pincode})
                    </span>
                  </div>
                  <p className="font-mono text-[11px] uppercase text-zinc-500">
                    CREW: {b.assignedStylist || "Pending Dispatch"}
                  </p>
                </div>
                <div className="sm:text-right font-mono tabular-nums flex flex-col sm:items-end justify-between gap-3">
                  <div>
                    <span className="text-xl font-bold text-[#111111]">
                      ₹{b.totalAmount.toLocaleString("en-IN")}
                    </span>
                    {b.notes && (
                      <p className="text-[11px] text-zinc-500 mt-1 max-w-xs">
                        {b.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status !== "Completed" && b.status !== "Cancelled" && (
                      confirmAction?.id === b.id &&
                      confirmAction.type === "cancel" ? (
                        <div className="flex items-center border border-[#111111] divide-x divide-[#111111]">
                          <button
                            className="px-2.5 py-1.5 bg-[#FF4D00] text-white text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                            disabled={busyId === b.id}
                            type="button"
                            onClick={() => void handleCancelBooking(b.id)}
                          >
                            CONFIRM CANCEL
                          </button>
                          <button
                            className="px-2.5 py-1.5 bg-white text-[#111111] text-[10px] font-bold uppercase cursor-pointer"
                            type="button"
                            onClick={() => setConfirmAction(null)}
                          >
                            KEEP
                          </button>
                        </div>
                      ) : (
                        <button
                          className="px-3 py-1.5 border border-[#111111] bg-[#F9F9F8] text-[#111111] text-[11px] font-bold uppercase hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                          type="button"
                          onClick={() =>
                            setConfirmAction({ id: b.id, type: "cancel" })
                          }
                        >
                          CANCEL BOOKING
                        </button>
                      )
                    )}

                    {confirmAction?.id === b.id &&
                    confirmAction.type === "delete" ? (
                      <div className="flex items-center border border-[#111111] divide-x divide-[#111111]">
                        <button
                          className="px-2.5 py-1.5 bg-[#111111] text-white text-[10px] font-bold uppercase cursor-pointer disabled:opacity-50"
                          disabled={busyId === b.id}
                          type="button"
                          onClick={() => void handleDeleteBooking(b.id)}
                        >
                          CONFIRM DELETE
                        </button>
                        <button
                          className="px-2.5 py-1.5 bg-white text-[#111111] text-[10px] font-bold uppercase cursor-pointer"
                          type="button"
                          onClick={() => setConfirmAction(null)}
                        >
                          CANCEL
                        </button>
                      </div>
                    ) : (
                      <button
                        className="px-3 py-1.5 border border-[#111111] bg-white text-[#FF4D00] text-[11px] font-bold uppercase hover:bg-[#FF4D00] hover:text-white transition-colors cursor-pointer"
                        type="button"
                        onClick={() =>
                          setConfirmAction({ id: b.id, type: "delete" })
                        }
                      >
                        DELETE
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Right 4 Columns: Express Razorpay Booking Form */}
      <section className="lg:col-span-4 bg-white border-t lg:border-t-0 border-[#111111]">
        <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
          EXPRESS SLOT RESERVATION
        </div>

        <form className="p-6 space-y-4" onSubmit={handleQuickBook}>
          {createdBanner && (
            <div className="border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs font-bold text-[#111111] flex items-center gap-2">
              <Check className="h-4 w-4 text-[#FF4D00] shrink-0" />
              <span>{createdBanner}</span>
            </div>
          )}

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="u-pkg"
            >
              SELECT DECOR PACKAGE *
            </label>
            <select
              className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="u-pkg"
              value={selectedPkg}
              onChange={(e) => setSelectedPkg(e.target.value)}
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} — ₹{p.price}
                </option>
              ))}
            </select>
          </div>

          <div className="border border-[#111111] bg-[#F9F9F8] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                BOOKING MODE (BASE STARTS TOMORROW)
              </span>
              <button
                aria-pressed={isEmergency}
                className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider border border-[#111111] cursor-pointer transition-colors ${
                  isEmergency
                    ? "bg-[#FF4D00] text-white"
                    : "bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
                }`}
                type="button"
                onClick={() => {
                  const next = !isEmergency;
                  setIsEmergency(next);
                  if (next) {
                    setEventDate(getIstDateString(0));
                  } else if (eventDate < getMinBookingDate(TIME_SLOTS, false)) {
                    setEventDate(getDefaultScheduledDate());
                  }
                }}
              >
                {isEmergency
                  ? `EMERGENCY ACTIVE (+₹${EMERGENCY_BOOKING_FEE})`
                  : `EMERGENCY CUSTOM (+₹${EMERGENCY_BOOKING_FEE})`}
              </button>
            </div>
            <p className="font-mono text-[10px] text-zinc-600">
              {isEmergency
                ? `Same-day custom priority dispatch enabled (+₹${EMERGENCY_BOOKING_FEE} emergency fee).`
                : "Standard slots start tomorrow; today only shows upcoming non-elapsed windows."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="u-date"
              >
                EVENT DATE *
              </label>
              <input
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="u-date"
                min={minBookingDate}
                required
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div>
              {isEmergency ? (
                <>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5 text-[#FF4D00]"
                    htmlFor="u-custom-time"
                  >
                    CUSTOM EMERGENCY TIME *
                  </label>
                  <input
                    className="h-11 w-full rounded-none border border-[#FF4D00] bg-white px-3 font-mono text-xs text-[#111111] focus:outline-none"
                    id="u-custom-time"
                    placeholder="e.g. ASAP (90 mins)"
                    required
                    type="text"
                    value={customEmergencyTime}
                    onChange={(e) => setCustomEmergencyTime(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                    htmlFor="u-slot"
                  >
                    TIME WINDOW *
                  </label>
                  {availableSlots.length === 0 ? (
                    <button
                      className="h-11 w-full rounded-none border border-[#FF4D00] bg-[#FF4D00]/10 px-2 font-mono text-[10px] font-bold uppercase text-[#FF4D00] cursor-pointer"
                      type="button"
                      onClick={() => setIsEmergency(true)}
                    >
                      NO SLOTS LEFT TODAY · USE EMERGENCY (+₹
                      {EMERGENCY_BOOKING_FEE})
                    </button>
                  ) : (
                    <select
                      className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="u-slot"
                      value={activeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                    >
                      {availableSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="space-y-2 border border-[#111111] bg-[#F9F9F8] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider"
                htmlFor="u-pincode"
              >
                01. DELIVERY PINCODE (ADMIN VERIFIED) *
              </label>
              <button
                className="inline-flex items-center gap-1 border border-[#111111] bg-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                disabled={detectingLocation}
                type="button"
                onClick={() => {
                  setError("");
                  void detectLocation().then((loc) => {
                    if (loc?.area) {
                      setArea((prev) => prev || loc.area);
                    }
                  });
                }}
              >
                <LocateFixed className="h-3 w-3 text-[#FF4D00]" />
                <span>
                  {detectingLocation ? "DETECTING..." : "AUTO DETECT"}
                </span>
              </button>
            </div>
            <div className="flex gap-2">
              <input
                className="h-11 flex-1 rounded-none border border-[#111111] bg-white px-3 font-mono text-sm text-[#111111] focus:border-[#FF4D00] focus:outline-none tabular-nums"
                id="u-pincode"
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
                className="h-11 shrink-0 border border-[#111111] bg-[#111111] px-4 font-mono text-[11px] font-bold uppercase text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer disabled:opacity-50"
                disabled={pincodeStatus.state === "checking"}
                type="button"
                onClick={() => void verifyPincode()}
              >
                {pincodeStatus.state === "checking"
                  ? "CHECKING..."
                  : pincodeStatus.state === "available"
                    ? "VERIFIED"
                    : "VERIFY"}
              </button>
            </div>
            {locationError && (
              <p className="font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                {locationError}
              </p>
            )}
            {pincodeStatus.state === "available" ? (
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
                <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span>{pincodeStatus.message}</span>
              </p>
            ) : pincodeStatus.state === "unavailable" ? (
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                  {pincodeStatus.message}
                </p>
                {pincodeStatus.activeZones.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {pincodeStatus.activeZones.slice(0, 4).map((zone) => (
                      <button
                        key={zone.zoneName}
                        className="border border-[#111111] bg-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                        type="button"
                        onClick={() => {
                          if (zone.pincodes[0]) setPincode(zone.pincodes[0]);
                        }}
                      >
                        {zone.zoneName}: {zone.pincodes[0]}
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

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="u-coupon"
            >
              COUPON CODE (PAY FULL ONLY)
            </label>
            <input
              className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={paymentMode !== "full"}
              id="u-coupon"
              placeholder={
                paymentMode === "full" ? "E.G. WELCOME15" : "FULL PAY ONLY"
              }
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            />
          </div>

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="u-area"
            >
              COMPLETE ADDRESS / LOCALITY *
            </label>
            <input
              className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="u-area"
              placeholder={detectedArea || "Flat 402, Sector 12 Dwarka"}
              required
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
          </div>

          <div>
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5">
              RAZORPAY PAYMENT MODE *
            </span>
            <div className="grid grid-cols-2 border border-[#111111] divide-x divide-[#111111]">
              <button
                aria-pressed={paymentMode === "advance"}
                className={`h-10 font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  paymentMode === "advance"
                    ? "bg-[#111111] text-white"
                    : "bg-[#F9F9F8] text-[#111111]"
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
                className={`h-10 font-mono text-[11px] font-bold uppercase cursor-pointer ${
                  paymentMode === "full"
                    ? "bg-[#111111] text-white"
                    : "bg-[#F9F9F8] text-[#111111]"
                }`}
                type="button"
                onClick={() => setPaymentMode("full")}
              >
                PAY FULL (
                {computedTotal > 0
                  ? `₹${computedTotal.toLocaleString("en-IN")}`
                  : "ONLINE"}
                )
              </button>
            </div>
          </div>

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="u-notes"
            >
              DECORATOR NOTES
            </label>
            <textarea
              className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="u-notes"
              placeholder="Foil age digits, gate entry instructions, or theme preferences..."
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button
            className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
            disabled={creating}
            type="submit"
          >
            <span>
              {creating
                ? "OPENING RAZORPAY..."
                : `PAY ₹${payableNow.toLocaleString("en-IN")} & LOCK SLOT`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </section>
    </div>
  );
}
