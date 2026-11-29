"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  FileText,
  FolderTree,
  IndianRupee,
  MapPin,
  Package,
  RefreshCw,
  Tag,
} from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type { AdminOverviewPayload } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

const STATUS_STYLE: Record<string, string> = {
  Confirmed: "text-sky-400",
  "Stylist Assigned": "text-[#F3DE8A]",
  "In Progress": "text-amber-300",
  "Pickup Pending": "text-purple-400",
  Completed: "text-emerald-400",
  Cancelled: "text-rose-400",
};

export function AdminOverviewView() {
  const { adminFetch } = useAdminAuth();
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/overview");
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError(err.error || "Could not load overview metrics.");
        return;
      }
      const payload = (await res.json()) as AdminOverviewPayload;
      setData(payload);
    } catch {
      setError("Network error while loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/overview")
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setError(err.error || "Could not load overview metrics.");
          return;
        }
        const payload = (await res.json()) as AdminOverviewPayload;
        if (active) setData(payload);
      })
      .catch(() => {
        if (active) setError("Network error while loading dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">
            Himnts Operations &amp; CMS
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F9F8F8]">
            Website Management Overview
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] px-3.5 text-xs font-medium text-[#DFDFE8] hover:text-[#F9F8F8] cursor-pointer whitespace-nowrap"
            type="button"
            onClick={() => void loadOverview()}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <Link
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B] whitespace-nowrap"
            href="/admin/adm/packages"
          >
            <span>+ New Package</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-4 py-3 text-sm text-[#F5B7AD]">
          {error}
        </div>
      )}

      {/* KPI Grid (6 concise single-elevation cards with tabular numerals) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          {
            label: "Booked Revenue",
            value: data ? formatINR(data.metrics.totalRevenue) : "—",
            sub: `${data?.metrics.completedBookings ?? 0} completed`,
            icon: IndianRupee,
            href: "/admin/adm/bookings",
          },
          {
            label: "Active Bookings",
            value: data ? String(data.metrics.activeBookings) : "—",
            sub: "Dispatch & pickups",
            icon: CalendarCheck2,
            href: "/admin/adm/bookings",
          },
          {
            label: "Live Packages",
            value: data ? String(data.metrics.publishedPackages) : "—",
            sub: "Storefront catalog",
            icon: Package,
            href: "/admin/adm/packages",
          },
          {
            label: "Categories",
            value: data ? String(data.metrics.totalCategories) : "—",
            sub: "Wedding, Corp & more",
            icon: FolderTree,
            href: "/admin/adm/categories",
          },
          {
            label: "Active Coupons",
            value: data ? String(data.metrics.activeCoupons) : "—",
            sub: "Promo engine",
            icon: Tag,
            href: "/admin/adm/coupons",
          },
          {
            label: "Published Blogs",
            value: data ? String(data.metrics.publishedBlogs) : "—",
            sub: `${data?.metrics.activeServiceAreas ?? 0} active zones`,
            icon: FileText,
            href: "/admin/adm/blogs",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              className="group rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-4 transition-colors hover:border-[#F3DE8A]/50"
              href={card.href}
            >
              <div className="flex items-center justify-between text-xs text-[#B5B6CA]">
                <span>{card.label}</span>
                <Icon className="h-4 w-4 text-[#F3DE8A]" />
              </div>
              <p className="mt-2.5 font-mono text-2xl font-bold text-[#F9F8F8] tabular-nums">
                {loading && !data ? "..." : card.value}
              </p>
              <p className="mt-1 text-[11px] text-[#A3A4BA] group-hover:text-[#DFDFE8]">
                {card.sub}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Main Two-Column Grid: Recent Bookings + Quick Modules & Category Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent Bookings Table */}
        <section className="xl:col-span-8 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#F9F8F8]">
                Recent Bookings &amp; Dispatch Queue
              </h2>
              <p className="text-xs text-[#B5B6CA]">
                Upcoming setups and next-day rented prop pickups
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F3DE8A] hover:underline whitespace-nowrap"
              href="/admin/adm/bookings"
            >
              <span>Manage All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                  <th className="px-5 py-3">Order</th>
                  <th className="px-4 py-3">Customer &amp; Setup</th>
                  <th className="px-4 py-3">Slot &amp; Area</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#7E7F9A]/25">
                {loading && !data ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-5 py-3.5" colSpan={5}>
                        <div className="h-4 w-full rounded bg-[#323347]" />
                      </td>
                    </tr>
                  ))
                ) : data?.recentBookings.length ? (
                  data.recentBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      className="transition-colors hover:bg-[#1F202E]"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#F3DE8A] tabular-nums whitespace-nowrap">
                        {booking.orderId}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#F9F8F8]">
                          {booking.customerName}
                        </p>
                        <p className="text-xs text-[#B5B6CA] truncate max-w-[240px]">
                          {booking.packageTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-xs text-[#DFDFE8] tabular-nums">
                          {booking.eventDate} · {booking.timeSlot}
                        </p>
                        <p className="text-xs text-[#A3A4BA]">{booking.area}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            STATUS_STYLE[booking.status] || "text-[#DFDFE8]"
                          }`}
                        >
                          {booking.status}
                        </span>
                        <p className="text-[11px] text-[#A3A4BA]">
                          {booking.assignedStylist}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#F9F8F8] tabular-nums whitespace-nowrap">
                        {formatINR(booking.totalAmount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      className="px-5 py-10 text-center text-sm text-[#B5B6CA]"
                      colSpan={5}
                    >
                      No bookings recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Category Group Breakdown + Quick Management Shortcuts */}
        <div className="xl:col-span-4 space-y-6">
          <section className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F9F8F8]">
                Catalog by Occasion Group
              </h2>
              <Link
                className="text-xs font-semibold text-[#F3DE8A] hover:underline"
                href="/admin/adm/categories"
              >
                Edit
              </Link>
            </div>

            <div className="space-y-3">
              {(data?.categorySummary ?? []).map((row) => {
                const maxPkgs = Math.max(
                  1,
                  ...(data?.categorySummary.map((r) => r.packageCount) ?? [1])
                );
                const widthPct = Math.round((row.packageCount / maxPkgs) * 100);
                return (
                  <div key={row.group} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F9F8F8]">
                        {row.group}
                      </span>
                      <span className="font-mono text-[#B5B6CA] tabular-nums">
                        {row.categoryCount} cats · {row.packageCount} pkgs
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#272838]">
                      <div
                        className="h-full rounded-full bg-[#F3DE8A]"
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#F9F8F8]">
              Quick Management Actions
            </h2>
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  label: "Write New Blog Post",
                  sub: "SEO guides & decoration checklists",
                  href: "/admin/adm/blogs",
                  icon: FileText,
                },
                {
                  label: "Create Promo Coupon",
                  sub: "Flat ₹ or % discount codes with limits",
                  href: "/admin/adm/coupons",
                  icon: Tag,
                },
                {
                  label: "Manage Wedding & Corporate Categories",
                  sub: "Haldi, Mehendi, Inauguration, Office Milestones",
                  href: "/admin/adm/categories",
                  icon: FolderTree,
                },
                {
                  label: "Update NCR Pincode Zones",
                  sub: "Same-day express SLA & delivery fees",
                  href: "/admin/adm/service-areas",
                  icon: MapPin,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 py-2.5 transition-colors hover:border-[#F3DE8A]/60"
                    href={action.href}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="h-4 w-4 text-[#F3DE8A] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F9F8F8] truncate">
                          {action.label}
                        </p>
                        <p className="text-[11px] text-[#A3A4BA] truncate">
                          {action.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#A3A4BA] shrink-0" />
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
