"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type { AddonInputMode, AdminAddon } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface AddonFormState {
  id?: string;
  title: string;
  subtitle: string;
  price: string;
  isRented: boolean;
  requiresCustomInput: AddonInputMode;
  stockCount: string;
  isActive: boolean;
}

const EMPTY_ADDON: AddonFormState = {
  title: "",
  subtitle: "",
  price: "499",
  isRented: false,
  requiresCustomInput: "none",
  stockCount: "25",
  isActive: true,
};

export function AddonsManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminAddon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AddonFormState>(EMPTY_ADDON);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/addons");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/addons")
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
    setForm(EMPTY_ADDON);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (addon: AdminAddon) => {
    setForm({
      id: addon.id,
      title: addon.title,
      subtitle: addon.subtitle,
      price: String(addon.price),
      isRented: addon.isRented,
      requiresCustomInput: addon.requiresCustomInput,
      stockCount: String(addon.stockCount),
      isActive: addon.isActive,
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await adminFetch("/api/admin/resources/addons", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify({
          id: form.id,
          title: form.title,
          subtitle: form.subtitle,
          price: Number(form.price),
          isRented: form.isRented,
          requiresCustomInput: form.requiresCustomInput,
          stockCount: Number(form.stockCount),
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save add-on.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        form.id
          ? `Updated add-on "${data.item.title}".`
          : `Added "${data.item.title}".`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addon: AdminAddon) => {
    const res = await adminFetch(
      `/api/admin/resources/addons?id=${encodeURIComponent(addon.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setFeedback(`Deleted add-on "${addon.title}".`);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.08 // CUSTOMIZER UPSELLS &amp; PROP STOCK]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            ADD-ONS &amp; PROPS INVENTORY
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage foil age numbers, custom neon signs, cake plinths, and
            ribbon-cutting kits shown inside the Package Customizer.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>NEW ADD-ON</span>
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

      <div className="border border-[#111111] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#111111] bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  ADD-ON ITEM
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  PROP TYPE
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800 text-right">
                  PRICE
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800 text-right">
                  STOCK
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">STATUS</th>
                <th className="px-4 py-3.5 text-right">ACTIONS</th>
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
              ) : (
                items.map((addon) => (
                  <tr
                    key={addon.id}
                    className="hover:bg-[#F9F9F8] transition-colors"
                  >
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                      <p className="font-bold uppercase tracking-tight text-[#111111]">
                        {addon.title}
                      </p>
                      <p className="text-xs text-zinc-600">{addon.subtitle}</p>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] font-mono text-xs uppercase whitespace-nowrap text-[#111111]">
                      {addon.isRented ? "RENTED (24H)" : "CUSTOMER KEEPS"}
                      {addon.requiresCustomInput !== "none" && (
                        <span className="ml-2 font-bold text-[#FF4D00]">
                          · {addon.requiresCustomInput} INPUT
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] text-right font-mono font-bold text-[#111111] tabular-nums whitespace-nowrap">
                      +{formatINR(addon.price)}
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] text-right font-mono text-xs font-bold text-zinc-700 tabular-nums whitespace-nowrap">
                      {addon.stockCount} UNITS
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                          addon.isActive
                            ? "bg-[#111111] text-white"
                            : "bg-zinc-200 text-zinc-700"
                        }`}
                      >
                        {addon.isActive ? "ACTIVE" : "HIDDEN"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex border border-[#111111] divide-x divide-[#111111]">
                        <button
                          aria-label={`Edit ${addon.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => openEdit(addon)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${addon.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => void handleDelete(addon)}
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

      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
        >
          <div className="w-full max-w-lg border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                {form.id ? "EDIT ADD-ON" : "CREATE ADD-ON / PROP"}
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
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  ADD-ON TITLE *
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </label>

              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  SUBTITLE / DESCRIPTION
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  type="text"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PRICE (₹)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                    min={1}
                    required
                    type="number"
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    STOCK COUNT
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                    min={0}
                    type="number"
                    value={form.stockCount}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stockCount: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    CUSTOM INPUT
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-2.5 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    value={form.requiresCustomInput}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        requiresCustomInput: e.target.value as AddonInputMode,
                      }))
                    }
                  >
                    <option value="none">None</option>
                    <option value="digits">Age Digits</option>
                    <option value="text">Custom Name</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-5 font-mono text-xs uppercase text-[#111111]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isRented}
                    className="h-4 w-4 accent-[#FF4D00]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isRented: e.target.checked }))
                    }
                  />
                  <span>RENTED PROP (NEXT-DAY PICKUP)</span>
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
                  <span>ACTIVE IN CUSTOMIZER</span>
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
                  {saving ? "SAVING..." : "SAVE ADD-ON"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
