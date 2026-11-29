"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  MessageSquarePlus,
  Settings,
  Star,
  Tag,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import type { AdminBooking, CustomerReview } from "@/lib/admin-types";
import { getUserPortalPath } from "@/lib/user-portal";

interface OverviewCoupon {
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderValue: number;
}

export default function UserOverviewPage() {
  const { user, authFetch } = useRoleAuth();
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [coupons, setCoupons] = useState<OverviewCoupon[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const reloadOverview = useCallback(async () => {
    const [bData, rData] = await Promise.all([
      authFetch("/api/user/bookings").then((r) => (r.ok ? r.json() : null)),
      authFetch("/api/user/reviews").then((r) => (r.ok ? r.json() : null)),
    ]);
    if (bData) {
      setBookings(Array.isArray(bData.bookings) ? bData.bookings : []);
      setCoupons(
        Array.isArray(bData.activeCoupons) ? bData.activeCoupons : []
      );
    }
    if (rData) {
      setReviews(Array.isArray(rData.reviews) ? rData.reviews : []);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    Promise.all([
      authFetch("/api/user/bookings").then((r) => (r.ok ? r.json() : null)),
      authFetch("/api/user/reviews").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([bData, rData]) => {
        if (!active) return;
        if (bData) {
          setBookings(Array.isArray(bData.bookings) ? bData.bookings : []);
          setCoupons(
            Array.isArray(bData.activeCoupons) ? bData.activeCoupons : []
          );
        }
        if (rData) {
          setReviews(Array.isArray(rData.reviews) ? rData.reviews : []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch]);

  const handleBookingAction = async (
    id: string,
    mode: "cancel" | "delete"
  ) => {
    setBusyKey(id);
    setActionError("");
    try {
      const res =
        mode === "cancel"
          ? await authFetch("/api/user/bookings", {
              method: "PATCH",
              body: JSON.stringify({ id, action: "cancel" }),
            })
          : await authFetch(`/api/user/bookings?id=${encodeURIComponent(id)}`, {
              method: "DELETE",
            });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || `Unable to ${mode} booking.`);
        return;
      }
      await reloadOverview();
    } catch {
      setActionError("Network error while updating booking.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setBusyKey(reviewId);
    setActionError("");
    try {
      const res = await authFetch(
        `/api/user/reviews?id=${encodeURIComponent(reviewId)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error || "Unable to delete review.");
        return;
      }
      await reloadOverview();
    } catch {
      setActionError("Network error while deleting review.");
    } finally {
      setBusyKey(null);
    }
  };

  const basePath = getUserPortalPath(user);
  const activeBookings = bookings.filter(
    (b) => b.status !== "Completed" && b.status !== "Cancelled"
  ).length;
  const totalSpent = bookings
    .filter((b) => b.status !== "Cancelled" && b.paymentStatus !== "Refunded")
    .reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="divide-y divide-[#111111]">
      {/* KPI Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-[#111111] gap-[1px]">
        <div className="bg-white p-6 space-y-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            TOTAL CELEBRATIONS
          </span>
          <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
            {loading ? "—" : bookings.length}
          </p>
        </div>
        <div className="bg-white p-6 space-y-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            ACTIVE DISPATCHES
          </span>
          <p className="font-mono text-3xl font-black text-[#FF4D00] tabular-nums">
            {loading ? "—" : activeBookings}
          </p>
        </div>
        <div className="bg-white p-6 space-y-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            REVIEWS SUBMITTED
          </span>
          <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
            {loading ? "—" : reviews.length}
          </p>
        </div>
        <div className="bg-white p-6 space-y-1">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
            BOOKED VALUE
          </span>
          <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
            {loading ? "—" : `₹${totalSpent.toLocaleString("en-IN")}`}
          </p>
        </div>
      </section>

      {actionError && (
        <div className="bg-[#FF4D00]/10 px-6 py-3 font-mono text-xs font-bold text-[#FF4D00]">
          {actionError}
        </div>
      )}

      {/* Main Split: Recent Bookings + Quick Actions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#111111]">
        {/* Left 8 Cols: Recent Bookings */}
        <div className="lg:col-span-8 bg-white">
          <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>RECENT BOOKINGS ({bookings.length})</span>
            <Link
              className="text-[#FF4D00] hover:underline"
              href={`${basePath}/bookings`}
            >
              MANAGE &amp; BOOK SLOT →
            </Link>
          </div>

          {loading ? (
            <div className="p-8 font-mono text-xs uppercase text-zinc-500">
              LOADING CELEBRATION HISTORY...
            </div>
          ) : bookings.length === 0 ? (
            <div className="p-8 space-y-4">
              <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
                [NO BOOKINGS YET]
              </p>
              <h2 className="text-2xl font-black uppercase tracking-tight">
                READY TO BOOK YOUR FIRST CELEBRATION?
              </h2>
              <p className="text-sm text-zinc-600 max-w-lg">
                Reserve an upcoming slot with ₹499 Razorpay advance lock or
                explore all decoration types in our catalog.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  className="inline-flex items-center gap-2 bg-[#FF4D00] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors"
                  href={`${basePath}/bookings`}
                >
                  <span>BOOK EXPRESS SLOT</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  className="inline-flex items-center gap-2 border border-[#111111] bg-white text-[#111111] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors"
                  href="/catalog"
                >
                  <span>EXPLORE /CATALOG</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#111111]">
              {bookings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase">
                      <span className="bg-[#111111] text-white px-2 py-0.5">
                        {b.orderId}
                      </span>
                      <span className="border border-[#111111] px-2 py-0.5 text-[#FF4D00]">
                        {b.status}
                      </span>
                      <span className="text-zinc-500">{b.paymentStatus}</span>
                    </div>
                    <h3 className="text-base font-black uppercase tracking-tight">
                      {b.packageTitle}
                    </h3>
                    <p className="font-mono text-xs text-zinc-600">
                      {b.eventDate} · {b.timeSlot} · {b.area}
                    </p>
                  </div>
                  <div className="sm:text-right font-mono tabular-nums flex flex-col sm:items-end gap-2">
                    <span className="text-lg font-black text-[#111111]">
                      ₹{b.totalAmount.toLocaleString("en-IN")}
                    </span>
                    <div className="flex items-center gap-2">
                      {b.status !== "Completed" &&
                        b.status !== "Cancelled" && (
                          <button
                            className="px-2.5 py-1 border border-[#111111] bg-[#F9F9F8] text-[10px] font-bold uppercase hover:bg-[#111111] hover:text-white cursor-pointer disabled:opacity-50"
                            disabled={busyKey === b.id}
                            type="button"
                            onClick={() =>
                              void handleBookingAction(b.id, "cancel")
                            }
                          >
                            CANCEL
                          </button>
                        )}
                      <button
                        className="px-2.5 py-1 border border-[#111111] bg-white text-[#FF4D00] text-[10px] font-bold uppercase hover:bg-[#FF4D00] hover:text-white cursor-pointer disabled:opacity-50"
                        disabled={busyKey === b.id}
                        type="button"
                        onClick={() => void handleBookingAction(b.id, "delete")}
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 4 Cols: Customer Shortcuts & Highlights */}
        <div className="lg:col-span-4 bg-[#F9F9F8] divide-y divide-[#111111]">
          <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
            PORTAL ACTIONS
          </div>

          <Link
            className="p-5 bg-white hover:bg-[#F9F9F8] flex items-center justify-between gap-3 transition-colors"
            href={`${basePath}/bookings`}
          >
            <div className="flex items-center gap-3">
              <CalendarCheck2 className="h-5 w-5 text-[#FF4D00] shrink-0" />
              <div>
                <p className="font-mono text-xs font-bold uppercase">
                  BOOK / TRACK SLOTS
                </p>
                <p className="text-xs text-zinc-600">
                  Lock standard or emergency slots via Razorpay
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>

          <Link
            className="p-5 bg-white hover:bg-[#F9F9F8] flex items-center justify-between gap-3 transition-colors"
            href={`${basePath}/reviews`}
          >
            <div className="flex items-center gap-3">
              <MessageSquarePlus className="h-5 w-5 text-[#FF4D00] shrink-0" />
              <div>
                <p className="font-mono text-xs font-bold uppercase">
                  WRITE A REVIEW ({reviews.length})
                </p>
                <p className="text-xs text-zinc-600">
                  Rate your stylist &amp; share celebration feedback
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>

          <Link
            className="p-5 bg-white hover:bg-[#F9F9F8] flex items-center justify-between gap-3 transition-colors"
            href={`${basePath}/coupons`}
          >
            <div className="flex items-center gap-3">
              <Tag className="h-5 w-5 text-[#FF4D00] shrink-0" />
              <div>
                <p className="font-mono text-xs font-bold uppercase">
                  MEMBER COUPONS ({coupons.length})
                </p>
                <p className="text-xs text-zinc-600">
                  Active promo codes for instant checkout savings
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>

          <Link
            className="p-5 bg-white hover:bg-[#F9F9F8] flex items-center justify-between gap-3 transition-colors"
            href={`${basePath}/settings`}
          >
            <div className="flex items-center gap-3">
              <Settings className="h-5 w-5 text-[#FF4D00] shrink-0" />
              <div>
                <p className="font-mono text-xs font-bold uppercase">
                  PROFILE &amp; SECURITY
                </p>
                <p className="text-xs text-zinc-600">
                  Update @handle, mobile number &amp; password
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>

          {reviews.length > 0 && (
            <div className="p-5 bg-white space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  YOUR LATEST REVIEW
                </span>
                <button
                  className="font-mono text-[10px] font-bold uppercase text-[#FF4D00] hover:underline cursor-pointer disabled:opacity-50"
                  disabled={busyKey === reviews[0].id}
                  type="button"
                  onClick={() => void handleDeleteReview(reviews[0].id)}
                >
                  DELETE
                </button>
              </div>
              <div className="flex items-center gap-1 text-[#FF4D00]">
                {Array.from({ length: reviews[0].rating }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-[#FF4D00]" />
                ))}
              </div>
              <p className="font-bold text-sm uppercase">{reviews[0].title}</p>
              <p className="text-xs text-zinc-600 line-clamp-2">
                {reviews[0].comment}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
