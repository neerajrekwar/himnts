"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  Check,
  LogOut,
  MapPin,
  Package,
  RefreshCw,
  Tag,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import type { AdminBooking } from "@/lib/admin-types";

interface UserCoupon {
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderValue: number;
}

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

export default function UserAccountPage() {
  const router = useRouter();
  const { isAuthenticated, user, authFetch, logout } = useRoleAuth();

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [coupons, setCoupons] = useState<UserCoupon[]>([]);
  const [packages, setPackages] = useState<UserPackageOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Quick booking form state
  const [selectedPkg, setSelectedPkg] = useState("rose-gold-sequin-arch");
  const [eventDate, setEventDate] = useState("2026-12-05");
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [pincode, setPincode] = useState("110075");
  const [area, setArea] = useState("");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);
  const [createdBanner, setCreatedBanner] = useState("");

  const loadAccountData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/user/bookings");
      if (res.status === 401 || res.status === 403) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load account bookings.");
        return;
      }
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      setCoupons(Array.isArray(data.activeCoupons) ? data.activeCoupons : []);
      setPackages(
        Array.isArray(data.activePackages) ? data.activePackages : []
      );
      if (Array.isArray(data.activePackages) && data.activePackages.length > 0) {
        setSelectedPkg((prev) => prev || data.activePackages[0].id);
      }
    } catch {
      setError("Network error while loading your bookings.");
    } finally {
      setLoading(false);
    }
  }, [authFetch, router]);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "user" && user.role !== "admin") {
      router.replace("/login");
      return;
    }
    let active = true;
    authFetch("/api/user/bookings")
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401 || res.status === 403) {
          router.replace("/login");
          return;
        }
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Failed to load account bookings.");
          return;
        }
        setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        setCoupons(Array.isArray(data.activeCoupons) ? data.activeCoupons : []);
        setPackages(
          Array.isArray(data.activePackages) ? data.activePackages : []
        );
        if (
          Array.isArray(data.activePackages) &&
          data.activePackages.length > 0
        ) {
          setSelectedPkg((prev) => prev || data.activePackages[0].id);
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
  }, [isAuthenticated, user, router, authFetch]);

  const handleQuickBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatedBanner("");
    setError("");
    setCreating(true);
    try {
      const res = await authFetch("/api/user/bookings", {
        method: "POST",
        body: JSON.stringify({
          packageId: selectedPkg,
          eventDate,
          timeSlot,
          pincode,
          area,
          phone: user?.phone || "",
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create booking.");
        return;
      }
      setCreatedBanner(
        `SLOT LOCKED // ORDER ${data.item.orderId} CONFIRMED FOR ${data.item.eventDate}`
      );
      setArea("");
      setNotes("");
      await loadAccountData();
    } catch {
      setError("Network error while booking slot.");
    } finally {
      setCreating(false);
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-600">
        REDIRECTING TO /LOGIN...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      {/* Top Authenticated Identity Bar */}
      <section className="border-b border-[#111111] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-8 space-y-2">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.USER // AUTHENTICATED CUSTOMER HUB]
            </p>
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tighter text-[#111111]">
              {user.name}
            </h1>
            <p className="font-mono text-xs uppercase tracking-wider text-zinc-600">
              {user.email} {user.phone ? `· ${user.phone}` : ""} · ROLE:{" "}
              {user.role.toUpperCase()}
            </p>
          </div>
          <div className="lg:col-span-4 grid grid-cols-2 divide-x divide-[#111111]">
            <button
              className="flex flex-col items-center justify-center gap-2 p-5 bg-[#F9F9F8] hover:bg-white font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              type="button"
              onClick={loadAccountData}
            >
              <RefreshCw className="h-4 w-4 text-[#FF4D00]" />
              <span>REFRESH SLOTS</span>
            </button>
            <button
              className="flex flex-col items-center justify-center gap-2 p-5 bg-[#111111] text-white hover:bg-[#FF4D00] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              type="button"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              <span>SIGN OUT</span>
            </button>
          </div>
        </div>
      </section>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        {/* Left 8 Columns: Bookings Ledger */}
        <section className="lg:col-span-8 lg:border-r border-[#111111] flex flex-col">
          <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>MY CELEBRATION BOOKINGS ({bookings.length})</span>
            <span>DELHI NCR LIVE DISPATCH</span>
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
                href="/"
              >
                <span>BROWSE FULL CATALOG</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#111111] bg-white border-b border-[#111111]">
              {bookings.map((b) => (
                <article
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
                  <div className="sm:text-right font-mono tabular-nums">
                    <span className="text-xl font-bold text-[#111111]">
                      ₹{b.totalAmount.toLocaleString("en-IN")}
                    </span>
                    {b.notes && (
                      <p className="text-[11px] text-zinc-500 mt-1 max-w-xs">
                        {b.notes}
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Active Coupons Strip */}
          {coupons.length > 0 && (
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                <Tag className="h-4 w-4 text-[#FF4D00]" />
                <span>ACTIVE MEMBER PROMO CODES</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] bg-[#111111] gap-[1px]">
                {coupons.slice(0, 4).map((cpn) => (
                  <div key={cpn.code} className="bg-white p-4 space-y-1">
                    <div className="flex items-center justify-between font-mono text-xs font-bold">
                      <span className="text-[#FF4D00]">{cpn.code}</span>
                      <span className="text-[#111111]">
                        {cpn.discountType === "percentage"
                          ? `${cpn.discountValue}% OFF`
                          : `₹${cpn.discountValue} OFF`}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600">{cpn.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right 4 Columns: Express Slot Reservation */}
        <section className="lg:col-span-4 bg-white flex flex-col">
          <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>EXPRESS SLOT RESERVATION</span>
            <Package className="h-3.5 w-3.5 text-[#FF4D00]" />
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
                htmlFor="acct-pkg"
              >
                SELECT DECOR PACKAGE
              </label>
              <select
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="acct-pkg"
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                  htmlFor="acct-date"
                >
                  EVENT DATE
                </label>
                <input
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="acct-date"
                  required
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                />
              </div>
              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                  htmlFor="acct-slot"
                >
                  TIME WINDOW
                </label>
                <select
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="acct-slot"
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
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                  htmlFor="acct-pincode"
                >
                  PINCODE (6 DIGITS)
                </label>
                <input
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="acct-pincode"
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
              <div>
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                  htmlFor="acct-area"
                >
                  LOCALITY / SECTOR
                </label>
                <input
                  className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="acct-area"
                  placeholder="Dwarka Sector 12"
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="acct-notes"
              >
                DECORATOR NOTES
              </label>
              <textarea
                className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="acct-notes"
                placeholder="Foil age digits, gate entry instructions, or theme preferences..."
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <button
              className="flex h-12 w-full items-center justify-between rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
              disabled={creating}
              type="submit"
            >
              <span>{creating ? "LOCKING SLOT..." : "LOCK DECOR SLOT NOW"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
