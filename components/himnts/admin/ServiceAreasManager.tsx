"use client";

import { useCallback, useEffect, useState } from "react";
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.07 // DELIVERY COVERAGE &amp; SLAS]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            SERVICE AREAS &amp; PINCODES
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Control which Delhi NCR pincodes qualify for 90-minute same-day
            setup vs. next-day scheduled dispatch.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>ADD ZONE</span>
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

      <div className="grid grid-cols-1 md:grid-cols-2 border border-[#111111] bg-white">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-40 animate-pulse border-b border-r border-[#111111] bg-[#F9F9F8]"
            />
          ))
        ) : (
          items.map((area, idx) => (
            <div
              key={area.id}
              className={`flex flex-col justify-between border-b border-[#111111] ${
                idx % 2 === 0 ? "md:border-r" : ""
              }`}
            >
              <div>
                <div className="border-b border-[#111111] bg-[#F9F9F8] px-5 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <MapPin className="h-4 w-4 text-[#FF4D00] shrink-0" />
                    <h2 className="font-mono text-sm font-bold uppercase text-[#111111] truncate">
                      {area.zoneName}
                    </h2>
                  </div>
                  <span
                    className={`px-2 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap ${
                      area.isActive
                        ? "bg-[#111111] text-white"
                        : "bg-zinc-200 text-zinc-700"
                    }`}
                  >
                    {area.isActive ? "ACTIVE" : "PAUSED"}
                  </span>
                </div>

                <div className="p-5 space-y-3">
                  <p className="font-mono text-xs uppercase text-zinc-600">
                    {area.city} ·{" "}
                    <strong className="text-[#111111]">{area.expressSla}</strong>{" "}
                    ·{" "}
                    {area.deliveryFee === 0
                      ? "FREE DISPATCH"
                      : `${formatINR(area.deliveryFee)} FEE`}
                  </p>

                  <div className="border border-[#D4D4D8] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] tabular-nums">
                    <span className="block text-[10px] font-bold uppercase text-zinc-500 mb-1">
                      PINCODES ({area.pincodes.length})
                    </span>
                    {area.pincodes.join(", ") || "NONE CONFIGURED"}
                  </div>
                </div>
              </div>

              <div className="border-t border-[#111111] px-5 py-3 flex items-center justify-between bg-white">
                <span className="font-mono text-[11px] font-bold uppercase text-zinc-600">
                  {area.isSameDayAvailable
                    ? "SAME-DAY EXPRESS ENABLED"
                    : "NEXT-DAY SLOTS ONLY"}
                </span>
                <div className="inline-flex border border-[#111111] divide-x divide-[#111111]">
                  <button
                    aria-label={`Edit ${area.zoneName}`}
                    className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                    type="button"
                    onClick={() => openEdit(area)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    aria-label={`Delete ${area.zoneName}`}
                    className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
        >
          <div className="w-full max-w-lg border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                {form.id ? "EDIT SERVICE AREA" : "ADD SERVICE AREA ZONE"}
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
            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block sm:col-span-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    ZONE NAME *
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    required
                    type="text"
                    value={form.zoneName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, zoneName: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    CITY / REGION
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="text"
                    value={form.city}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    SLA LABEL
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="text"
                    value={form.expressSla}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expressSla: e.target.value }))
                    }
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    6-DIGIT PINCODES (COMMA SEPARATED)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    DELIVERY SURCHARGE (₹)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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

              <div className="flex flex-wrap gap-5 font-mono text-xs uppercase text-[#111111]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isSameDayAvailable}
                    className="h-4 w-4 accent-[#FF4D00]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isSameDayAvailable: e.target.checked,
                      }))
                    }
                  />
                  <span>SAME-DAY EXPRESS AVAILABLE</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isActive}
                    className="h-4 w-4 accent-[#FF4D00]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                  />
                  <span>ZONE ACTIVE</span>
                </label>
              </div>

              {error && (
                <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3 py-2 font-mono text-xs font-bold text-[#FF4D00]">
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
                  {saving ? "SAVING..." : "SAVE ZONE"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
