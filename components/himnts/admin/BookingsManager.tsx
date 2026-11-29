"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Plus, Search, Trash2, X } from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import { CUSTOMIZER_TIME_SLOTS } from "@/data/himnts-package-details";
import type {
  AdminBooking,
  AdminPackage,
  BookingWorkflowStatus,
  PaymentStatus,
} from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

const WORKFLOW_STATUSES: BookingWorkflowStatus[] = [
  "Confirmed",
  "Stylist Assigned",
  "In Progress",
  "Pickup Pending",
  "Completed",
  "Cancelled",
];

const PAYMENT_STATUSES: PaymentStatus[] = [
  "Paid",
  "Pay After Setup",
  "Refunded",
];

const STYLIST_CREWS = [
  "Pending Dispatch",
  "Vikram & Team A",
  "Deepak & Team B",
  "Sonia & Team C",
  "Rakesh & Team D",
];

export function BookingsManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminBooking[]>([]);
  const [packages, setPackages] = useState<AdminPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "All" | BookingWorkflowStatus
  >("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const [form, setForm] = useState({
    customerName: "",
    customerPhone: "",
    packageTitle: "",
    eventDate: new Date().toISOString().slice(0, 10),
    timeSlot: CUSTOMIZER_TIME_SLOTS[2] as string,
    pincode: "110075",
    area: "Dwarka Sector 12",
    totalAmount: "2499",
    paymentStatus: "Pay After Setup" as PaymentStatus,
    assignedStylist: "Vikram & Team A",
    notes: "",
  });

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/bookings");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setPackages(data.packages ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/bookings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setItems(data.items ?? []);
        setPackages(data.packages ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((b) => {
      const matchesQ =
        !q ||
        b.orderId.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.packageTitle.toLowerCase().includes(q) ||
        b.area.toLowerCase().includes(q) ||
        b.pincode.includes(q);
      const matchesStatus = statusFilter === "All" || b.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [items, search, statusFilter]);

  const openCreate = () => {
    const firstPkg = packages[0];
    setForm({
      customerName: "",
      customerPhone: "",
      packageTitle: firstPkg?.title ?? "Rose Gold Sequin Arch Setup",
      eventDate: new Date().toISOString().slice(0, 10),
      timeSlot: CUSTOMIZER_TIME_SLOTS[2],
      pincode: "110075",
      area: "Dwarka Sector 12",
      totalAmount: String(firstPkg?.price ?? 2499),
      paymentStatus: "Pay After Setup",
      assignedStylist: "Vikram & Team A",
      notes: "",
    });
    setError("");
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/resources/bookings", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          totalAmount: Number(form.totalAmount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create booking.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        `Logged order ${data.item.orderId} for ${data.item.customerName}.`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const patchBooking = async (
    id: string,
    patch: Partial<
      Pick<AdminBooking, "status" | "paymentStatus" | "assignedStylist">
    >
  ) => {
    const res = await adminFetch("/api/admin/resources/bookings", {
      method: "PUT",
      body: JSON.stringify({ id, ...patch }),
    });
    if (res.ok) {
      setFeedback("Booking updated.");
      await loadData();
    }
  };

  const handleDelete = async (booking: AdminBooking) => {
    const res = await adminFetch(
      `/api/admin/resources/bookings?id=${encodeURIComponent(booking.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setFeedback(`Removed booking ${booking.orderId}.`);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.06 // DISPATCH &amp; ORDER TRACKING]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            BOOKINGS &amp; STYLIST DISPATCH
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Assign decorator crews, track live installation status, manage
            rented prop pickups, and log WhatsApp bookings.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>LOG MANUAL BOOKING</span>
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between border border-[#111111] bg-white px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111]">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-[#FF4D00]" />
            {feedback}
          </span>
          <button
            className="text-zinc-500 hover:text-[#111111] cursor-pointer"
            type="button"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search + Workflow Status Filter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#111111]">
        <div className="relative lg:col-span-8">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            aria-label="Search bookings"
            className="h-11 w-full bg-white pl-10 pr-4 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:bg-[#F9F9F8] focus:outline-none"
            placeholder="SEARCH HMT ORDER ID, CUSTOMER, PINCODE, OR SETUP..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter by workflow status"
          className="h-11 lg:col-span-4 bg-white px-3.5 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-[#F9F9F8] focus:outline-none cursor-pointer"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "All" | BookingWorkflowStatus)
          }
        >
          <option value="All">ALL STATUSES ({items.length})</option>
          {WORKFLOW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Bookings Table */}
      <div className="border border-[#111111] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#111111] bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  ORDER &amp; CUSTOMER
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  PACKAGE &amp; SLOT
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  ASSIGNED CREW
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  WORKFLOW STATUS
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800 text-right">
                  AMOUNT &amp; PAYMENT
                </th>
                <th className="px-4 py-3.5 text-right">REMOVE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111111]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-4" colSpan={6}>
                      <div className="h-4 w-full bg-zinc-200" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-10 text-center font-mono text-xs uppercase text-zinc-500"
                    colSpan={6}
                  >
                    NO BOOKINGS MATCH YOUR FILTERS.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-[#F9F9F8] transition-colors"
                  >
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                      <p className="font-mono text-xs font-bold text-[#FF4D00] tabular-nums">
                        {b.orderId}
                      </p>
                      <p className="font-bold uppercase text-xs text-[#111111] mt-0.5">
                        {b.customerName}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {b.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                      <p className="font-bold text-[#111111] max-w-[230px] truncate">
                        {b.packageTitle}
                      </p>
                      <p className="font-mono text-xs text-zinc-700 tabular-nums">
                        {b.eventDate} · {b.timeSlot}
                      </p>
                      <p className="font-mono text-[11px] uppercase text-zinc-500">
                        {b.area} ({b.pincode})
                      </p>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                      <select
                        aria-label={`Assign stylist crew for ${b.orderId}`}
                        className="h-9 border border-[#111111] bg-white px-2.5 font-mono text-xs text-[#111111] focus:border-[#FF4D00] focus:outline-none cursor-pointer"
                        value={b.assignedStylist}
                        onChange={(e) =>
                          void patchBooking(b.id, {
                            assignedStylist: e.target.value,
                          })
                        }
                      >
                        {STYLIST_CREWS.map((crew) => (
                          <option key={crew} value={crew}>
                            {crew}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                      <select
                        aria-label={`Update workflow status for ${b.orderId}`}
                        className="h-9 border border-[#111111] bg-[#F9F9F8] px-2.5 font-mono text-xs font-bold uppercase text-[#111111] focus:border-[#FF4D00] focus:outline-none cursor-pointer"
                        value={b.status}
                        onChange={(e) =>
                          void patchBooking(b.id, {
                            status: e.target.value as BookingWorkflowStatus,
                          })
                        }
                      >
                        {WORKFLOW_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] text-right whitespace-nowrap">
                      <p className="font-mono font-bold text-[#111111] tabular-nums">
                        {formatINR(b.totalAmount)}
                      </p>
                      <select
                        aria-label={`Payment status for ${b.orderId}`}
                        className="mt-1 h-7 border border-[#111111] bg-white px-2 font-mono text-[10px] font-bold uppercase text-[#111111] focus:border-[#FF4D00] focus:outline-none cursor-pointer"
                        value={b.paymentStatus}
                        onChange={(e) =>
                          void patchBooking(b.id, {
                            paymentStatus: e.target.value as PaymentStatus,
                          })
                        }
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {b.status !== "Cancelled" &&
                          b.status !== "Completed" && (
                            <button
                              aria-label={`Cancel booking ${b.orderId}`}
                              className="inline-flex h-8 items-center justify-center border border-[#111111] bg-[#F9F9F8] px-2.5 font-mono text-[10px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                              type="button"
                              onClick={() =>
                                void patchBooking(b.id, {
                                  status: "Cancelled",
                                  ...(b.paidAmount && b.paidAmount > 0
                                    ? { paymentStatus: "Refunded" }
                                    : {}),
                                })
                              }
                            >
                              CANCEL
                            </button>
                          )}
                        <button
                          aria-label={`Delete booking ${b.orderId}`}
                          className="inline-flex h-8 w-8 items-center justify-center border border-[#111111] bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => void handleDelete(b)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Manual Booking Modal */}
      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-lg border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                LOG MANUAL WHATSAPP / PHONE BOOKING
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center border border-zinc-700 text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] cursor-pointer"
                type="button"
                onClick={() => setModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="p-6 space-y-4" onSubmit={handleCreate}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    CUSTOMER NAME *
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    required
                    type="text"
                    value={form.customerName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        customerName: e.target.value,
                      }))
                    }
                  />
                </label>
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PHONE / WHATSAPP *
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                    placeholder="+91 98100 12345"
                    required
                    type="tel"
                    value={form.customerPhone}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        customerPhone: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PACKAGE *
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    value={form.packageTitle}
                    onChange={(e) => {
                      const title = e.target.value;
                      const found = packages.find((p) => p.title === title);
                      setForm((prev) => ({
                        ...prev,
                        packageTitle: title,
                        totalAmount: found
                          ? String(found.price)
                          : prev.totalAmount,
                      }));
                    }}
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.title}>
                        {p.title} ({formatINR(p.price)})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    EVENT DATE
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="date"
                    value={form.eventDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, eventDate: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    2-HR ARRIVAL SLOT
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    value={form.timeSlot}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, timeSlot: e.target.value }))
                    }
                  >
                    {CUSTOMIZER_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    AREA / NEIGHBORHOOD
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="text"
                    value={form.area}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, area: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PINCODE &amp; TOTAL (₹)
                  </span>
                  <div className="mt-1 flex gap-2">
                    <input
                      className="h-10 w-24 border border-[#111111] bg-[#F9F9F8] px-2.5 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                      maxLength={6}
                      placeholder="110075"
                      type="text"
                      value={form.pincode}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                        }))
                      }
                    />
                    <input
                      className="h-10 flex-1 border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                      min={0}
                      type="number"
                      value={form.totalAmount}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          totalAmount: e.target.value,
                        }))
                      }
                    />
                  </div>
                </label>
              </div>

              {error && (
                <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2 font-mono text-xs font-bold text-[#FF4D00]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#111111] pt-4">
                <button
                  className="h-10 border border-[#111111] bg-white px-5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F9F9F8] cursor-pointer"
                  type="button"
                  onClick={() => setModalOpen(false)}
                >
                  CANCEL
                </button>
                <button
                  className="h-10 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] disabled:opacity-50 cursor-pointer"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "LOGGING..." : "CREATE BOOKING"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
