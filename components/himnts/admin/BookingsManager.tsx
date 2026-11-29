"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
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
  const [statusFilter, setStatusFilter] = useState<"All" | BookingWorkflowStatus>("All");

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
      setFeedback(`Logged order ${data.item.orderId} for ${data.item.customerName}.`);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const patchBooking = async (
    id: string,
    patch: Partial<Pick<AdminBooking, "status" | "paymentStatus" | "assignedStylist">>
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">
            Dispatch &amp; Order Tracking
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Bookings &amp; Stylist Dispatch
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Assign decorator crews, track live installation status, manage
            rented prop pickups, and log WhatsApp bookings.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>Log Manual Booking</span>
        </Button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" />
            {feedback}
          </span>
          <button
            className="text-emerald-200 hover:text-white cursor-pointer"
            type="button"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search + Workflow Status Filter */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A4BA]" />
          <input
            aria-label="Search bookings"
            className="h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#323347] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
            placeholder="Search by HMT order ID, customer, pincode, or setup..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter by workflow status"
          className="h-10 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] px-3.5 text-xs font-medium text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "All" | BookingWorkflowStatus)
          }
        >
          <option value="All">All Statuses ({items.length})</option>
          {WORKFLOW_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Bookings Table */}
      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                <th className="px-5 py-3.5">Order &amp; Customer</th>
                <th className="px-4 py-3.5">Package &amp; Slot</th>
                <th className="px-4 py-3.5">Assigned Crew</th>
                <th className="px-4 py-3.5">Workflow Status</th>
                <th className="px-4 py-3.5 text-right">Amount &amp; Payment</th>
                <th className="px-4 py-3.5 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7E7F9A]/25">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4" colSpan={6}>
                      <div className="h-4 w-full rounded bg-[#323347]" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-10 text-center text-sm text-[#B5B6CA]"
                    colSpan={6}
                  >
                    No bookings match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr
                    key={b.id}
                    className="transition-colors hover:bg-[#1F202E]"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-semibold text-[#F3DE8A] tabular-nums">
                        {b.orderId}
                      </p>
                      <p className="font-semibold text-[#F9F8F8] mt-0.5">
                        {b.customerName}
                      </p>
                      <p className="text-[11px] text-[#B5B6CA] tabular-nums">
                        {b.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#F9F8F8] max-w-[230px] truncate">
                        {b.packageTitle}
                      </p>
                      <p className="text-xs text-[#DFDFE8] tabular-nums">
                        {b.eventDate} · {b.timeSlot}
                      </p>
                      <p className="text-[11px] text-[#A3A4BA]">
                        {b.area} ({b.pincode})
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Assign stylist crew for ${b.orderId}`}
                        className="h-8 rounded-lg border border-[#7E7F9A]/30 bg-[#272838] px-2.5 text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Update workflow status for ${b.orderId}`}
                        className="h-8 rounded-lg border border-[#7E7F9A]/30 bg-[#272838] px-2.5 text-xs font-medium text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <p className="font-mono font-semibold text-[#F9F8F8] tabular-nums">
                        {formatINR(b.totalAmount)}
                      </p>
                      <select
                        aria-label={`Payment status for ${b.orderId}`}
                        className="mt-1 h-7 rounded-md border border-[#7E7F9A]/30 bg-[#272838] px-2 text-[11px] text-[#DFDFE8] focus:border-[#F3DE8A] focus:outline-none"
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
                    <td className="px-4 py-3.5 text-right">
                      <button
                        aria-label={`Delete booking ${b.orderId}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
                        type="button"
                        onClick={() => void handleDelete(b)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-lg rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                Log Manual WhatsApp / Phone Booking
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] cursor-pointer"
                type="button"
                onClick={() => setModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="p-6 space-y-4" onSubmit={handleCreate}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Customer Name *
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Phone / WhatsApp *
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Package *
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Event Date
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] [color-scheme:dark] focus:border-[#F3DE8A] focus:outline-none"
                    type="date"
                    value={form.eventDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, eventDate: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    2-Hr Arrival Slot
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Area / Neighborhood
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    type="text"
                    value={form.area}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, area: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Pincode &amp; Total (₹)
                  </span>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      className="h-10 w-24 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-2.5 font-mono text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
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
                      className="h-10 flex-1 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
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
                <p className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-3.5 py-2 text-xs text-[#F5B7AD]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#7E7F9A]/30 pt-4">
                <button
                  className="h-10 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#DFDFE8] cursor-pointer"
                  type="button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <Button
                  className="h-10 rounded-xl bg-[#EB9486] px-5 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B]"
                  isDisabled={saving}
                  type="submit"
                >
                  {saving ? "Logging..." : "Create Booking"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
