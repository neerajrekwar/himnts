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
  Confirmed: "bg-[#111111] text-white",
  "Stylist Assigned": "bg-[#FF4D00] text-white",
  "In Progress": "border border-[#FF4D00] text-[#FF4D00] bg-white",
  "Pickup Pending": "border border-[#111111] text-[#111111] bg-[#F9F9F8]",
  Completed: "bg-emerald-700 text-white",
  Cancelled: "bg-zinc-200 text-zinc-700",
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.01 // OPERATIONS &amp; CMS TELEMETRY]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            WEBSITE MANAGEMENT OVERVIEW
          </h1>
        </div>

        <div className="flex items-center border border-[#111111] divide-x divide-[#111111] bg-white shrink-0">
          <button
            className="inline-flex h-10 items-center gap-2 px-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#F9F9F8] cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            type="button"
            onClick={() => void loadOverview()}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>REFRESH</span>
          </button>
          <Link
            className="inline-flex h-10 items-center gap-2 bg-[#FF4D00] px-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="/admin/adm/packages"
          >
            <span>+ NEW PACKAGE</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="border border-[#FF4D00] bg-[#FF4D00]/10 px-4 py-3 font-mono text-xs font-bold uppercase text-[#FF4D00]">
          {error}
        </div>
      )}

      {/* KPI Matrix (6 bordered architectural cells) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 border border-[#111111] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
        {[
          {
            label: "BOOKED REVENUE",
            value: data ? formatINR(data.metrics.totalRevenue) : "—",
            sub: `${data?.metrics.completedBookings ?? 0} COMPLETED`,
            icon: IndianRupee,
            href: "/admin/adm/bookings",
          },
          {
            label: "ACTIVE BOOKINGS",
            value: data ? String(data.metrics.activeBookings) : "—",
            sub: "DISPATCH & PICKUPS",
            icon: CalendarCheck2,
            href: "/admin/adm/bookings",
          },
          {
            label: "LIVE PACKAGES",
            value: data ? String(data.metrics.publishedPackages) : "—",
            sub: "STOREFRONT CATALOG",
            icon: Package,
            href: "/admin/adm/packages",
          },
          {
            label: "CATEGORIES",
            value: data ? String(data.metrics.totalCategories) : "—",
            sub: "WEDDING, CORP & MORE",
            icon: FolderTree,
            href: "/admin/adm/categories",
          },
          {
            label: "ACTIVE COUPONS",
            value: data ? String(data.metrics.activeCoupons) : "—",
            sub: "PROMO ENGINE",
            icon: Tag,
            href: "/admin/adm/coupons",
          },
          {
            label: "PUBLISHED BLOGS",
            value: data ? String(data.metrics.publishedBlogs) : "—",
            sub: `${data?.metrics.activeServiceAreas ?? 0} ACTIVE ZONES`,
            icon: FileText,
            href: "/admin/adm/blogs",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              className="group p-4 hover:bg-[#111111] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href={card.href}
            >
              <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500 group-hover:text-zinc-300">
                <span>{card.label}</span>
                <Icon className="h-3.5 w-3.5 text-[#FF4D00]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold tabular-nums">
                {loading && !data ? "..." : card.value}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase text-zinc-500 group-hover:text-zinc-300">
                {card.sub}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Recent Bookings Table */}
        <section className="xl:col-span-8 border border-[#111111] bg-white">
          <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-5 py-3.5">
            <div>
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
                RECENT BOOKINGS &amp; DISPATCH QUEUE
              </h2>
            </div>
            <Link
              className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase text-[#FF4D00] hover:text-white transition-colors whitespace-nowrap"
              href="/admin/adm/bookings"
            >
              <span>MANAGE ALL</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#111111] bg-[#F9F9F8] font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                  <th className="px-4 py-3 border-r border-[#D4D4D8]">ORDER</th>
                  <th className="px-4 py-3 border-r border-[#D4D4D8]">
                    CUSTOMER &amp; SETUP
                  </th>
                  <th className="px-4 py-3 border-r border-[#D4D4D8]">
                    SLOT &amp; AREA
                  </th>
                  <th className="px-4 py-3 border-r border-[#D4D4D8]">STATUS</th>
                  <th className="px-4 py-3 text-right">AMOUNT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]">
                {loading && !data ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-4 py-4" colSpan={5}>
                        <div className="h-4 w-full bg-zinc-200" />
                      </td>
                    </tr>
                  ))
                ) : data?.recentBookings.length ? (
                  data.recentBookings.map((booking) => (
                    <tr
                      key={booking.id}
                      className="hover:bg-[#F9F9F8] transition-colors"
                    >
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] font-mono text-xs font-bold text-[#FF4D00] tabular-nums whitespace-nowrap">
                        {booking.orderId}
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                        <p className="font-bold uppercase text-xs text-[#111111]">
                          {booking.customerName}
                        </p>
                        <p className="text-xs text-zinc-600 truncate max-w-[240px]">
                          {booking.packageTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                        <p className="font-mono text-xs text-[#111111] tabular-nums">
                          {booking.eventDate} · {booking.timeSlot}
                        </p>
                        <p className="font-mono text-[11px] uppercase text-zinc-500">
                          {booking.area}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            STATUS_STYLE[booking.status] ||
                            "border border-[#111111] text-[#111111]"
                          }`}
                        >
                          {booking.status}
                        </span>
                        <p className="mt-1 font-mono text-[10px] uppercase text-zinc-500">
                          {booking.assignedStylist}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-[#111111] tabular-nums whitespace-nowrap">
                        {formatINR(booking.totalAmount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      className="px-5 py-10 text-center font-mono text-xs uppercase text-zinc-500"
                      colSpan={5}
                    >
                      NO BOOKINGS RECORDED YET.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Category Group Breakdown + Quick Modules */}
        <div className="xl:col-span-4 space-y-6">
          <section className="border border-[#111111] bg-white">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-5 py-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
                CATALOG BY OCCASION GROUP
              </h2>
              <Link
                className="font-mono text-[11px] font-bold uppercase text-[#FF4D00] hover:text-white"
                href="/admin/adm/categories"
              >
                EDIT →
              </Link>
            </div>

            <div className="p-5 space-y-4">
              {(data?.categorySummary ?? []).map((row) => {
                const maxPkgs = Math.max(
                  1,
                  ...(data?.categorySummary.map((r) => r.packageCount) ?? [1])
                );
                const widthPct = Math.round((row.packageCount / maxPkgs) * 100);
                return (
                  <div key={row.group} className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-bold uppercase text-[#111111]">
                        {row.group}
                      </span>
                      <span className="text-zinc-600 tabular-nums">
                        {row.categoryCount} CATS · {row.packageCount} PKGS
                      </span>
                    </div>
                    <div className="h-2 w-full border border-[#111111] bg-[#F9F9F8]">
                      <div
                        className="h-full bg-[#FF4D00]"
                        style={{ width: `${Math.max(8, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="border border-[#111111] bg-white">
            <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
                QUICK MANAGEMENT ACTIONS
              </h2>
            </div>
            <div className="divide-y divide-[#111111]">
              {[
                {
                  label: "WRITE NEW BLOG POST",
                  sub: "SEO guides & decoration checklists",
                  href: "/admin/adm/blogs",
                  icon: FileText,
                },
                {
                  label: "CREATE PROMO COUPON",
                  sub: "Flat ₹ or % discount codes with limits",
                  href: "/admin/adm/coupons",
                  icon: Tag,
                },
                {
                  label: "WEDDING & CORP CATEGORIES",
                  sub: "Haldi, Mehendi, Inauguration, Milestones",
                  href: "/admin/adm/categories",
                  icon: FolderTree,
                },
                {
                  label: "UPDATE NCR PINCODE ZONES",
                  sub: "Same-day express SLA & delivery fees",
                  href: "/admin/adm/service-areas",
                  icon: MapPin,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.label}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#F9F9F8] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    href={action.href}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className="h-4 w-4 text-[#FF4D00] shrink-0" />
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold uppercase text-[#111111] truncate">
                          {action.label}
                        </p>
                        <p className="text-[11px] text-zinc-600 truncate">
                          {action.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#111111] shrink-0" />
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
