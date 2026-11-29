"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { Check, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type { AdminServiceArea } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface AreaFormState {
  id?: string;
  zoneName: string;
  city: string;
  pincodesText: string;
  expressSla: string;
  deliveryFee: string;
  isSameDayAvailable: boolean;
  isActive: boolean;
}

const EMPTY_AREA: AreaFormState = {
  zoneName: "",
  city: "Delhi NCR",
  pincodesText: "110075, 110077",
  expressSla: "90 Min Express",
  deliveryFee: "0",
  isSameDayAvailable: true,
  isActive: true,
};

export function ServiceAreasManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminServiceArea[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AreaFormState>(EMPTY_AREA);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/service-areas");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/service-areas")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setItems(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  const openCreate = () => {
    setForm(EMPTY_AREA);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (area: AdminServiceArea) => {
    setForm({
      id: area.id,
      zoneName: area.zoneName,
      city: area.city,
      pincodesText: area.pincodes.join(", "),
      expressSla: area.expressSla,
      deliveryFee: String(area.deliveryFee),
      isSameDayAvailable: area.isSameDayAvailable,
      isActive: area.isActive,
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const pincodes = form.pincodesText
        .split(/[,\s]+/)
        .map((p) => p.replace(/\D/g, "").slice(0, 6))
        .filter((p) => p.length === 6);

      const res = await adminFetch("/api/admin/resources/service-areas", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify({
          id: form.id,
          zoneName: form.zoneName,
          city: form.city,
          pincodes,
          expressSla: form.expressSla,
          deliveryFee: Number(form.deliveryFee),
          isSameDayAvailable: form.isSameDayAvailable,
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save service area.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        form.id
          ? `Updated zone "${data.item.zoneName}".`
          : `Added zone "${data.item.zoneName}".`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (area: AdminServiceArea) => {
    const res = await adminFetch(
      `/api/admin/resources/service-areas?id=${encodeURIComponent(area.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setFeedback(`Deleted zone "${area.zoneName}".`);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">
            Delivery Coverage &amp; SLAs
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Service Areas &amp; Pincodes
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Control which Delhi NCR pincodes qualify for 90-minute same-day
            setup vs. next-day scheduled dispatch.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>Add Zone</span>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]"
            />
          ))
        ) : (
          items.map((area) => (
            <div
              key={area.id}
              className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#F3DE8A] shrink-0" />
                    <h2 className="text-base font-semibold text-[#F9F8F8]">
                      {area.zoneName}
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[#B5B6CA]">
                    {area.city} · {area.expressSla} ·{" "}
                    {area.deliveryFee === 0
                      ? "Free Dispatch"
                      : `${formatINR(area.deliveryFee)} fee`}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    area.isActive ? "text-emerald-400" : "text-[#A3A4BA]"
                  }`}
                >
                  {area.isActive ? "Active" : "Paused"}
                </span>
              </div>

              <div className="text-xs font-mono text-[#DFDFE8] tabular-nums">
                <span className="text-[#A3A4BA] font-sans mr-1.5">
                  Pincodes ({area.pincodes.length}):
                </span>
                {area.pincodes.join(", ") || "None configured"}
              </div>

              <div className="flex items-center justify-between border-t border-[#7E7F9A]/30 pt-3 text-xs">
                <span className="text-[#B5B6CA]">
                  {area.isSameDayAvailable
                    ? "Same-day express enabled"
                    : "Next-day slots only"}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    aria-label={`Edit ${area.zoneName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#F3DE8A] cursor-pointer"
                    type="button"
                    onClick={() => openEdit(area)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    aria-label={`Delete ${area.zoneName}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
                    type="button"
                    onClick={() => void handleDelete(area)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                {form.id ? "Edit Service Area" : "Add Service Area Zone"}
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
            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Zone Name *
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    required
                    type="text"
                    value={form.zoneName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, zoneName: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    City / Region
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    type="text"
                    value={form.city}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    SLA Label
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    type="text"
                    value={form.expressSla}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expressSla: e.target.value }))
                    }
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    6-Digit Pincodes (comma separated)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="110075, 110077, 110078"
                    type="text"
                    value={form.pincodesText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        pincodesText: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Delivery Surcharge (₹)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={0}
                    type="number"
                    value={form.deliveryFee}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        deliveryFee: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-5 text-xs text-[#DFDFE8]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isSameDayAvailable}
                    className="h-4 w-4 accent-[#F3DE8A]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isSameDayAvailable: e.target.checked,
                      }))
                    }
                  />
                  <span>Same-Day Express Available</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isActive}
                    className="h-4 w-4 accent-[#F3DE8A]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                  />
                  <span>Zone Active</span>
                </label>
              </div>

              {error && (
                <p className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-3 py-2 text-xs text-[#F5B7AD]">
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
                  {saving ? "Saving..." : "Save Zone"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
