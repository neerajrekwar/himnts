"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@heroui/react";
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">
            Customizer Upsells &amp; Prop Stock
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Add-Ons &amp; Props Inventory
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Manage foil age numbers, custom neon signs, cake plinths, and
            ribbon-cutting kits shown inside the Package Customizer.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>New Add-On</span>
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

      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                <th className="px-5 py-3.5">Add-On Item</th>
                <th className="px-4 py-3.5">Prop Type</th>
                <th className="px-4 py-3.5 text-right">Price</th>
                <th className="px-4 py-3.5 text-right">Stock</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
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
              ) : (
                items.map((addon) => (
                  <tr
                    key={addon.id}
                    className="transition-colors hover:bg-[#1F202E]"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#F9F8F8]">
                        {addon.title}
                      </p>
                      <p className="text-xs text-[#B5B6CA]">{addon.subtitle}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs whitespace-nowrap text-[#DFDFE8]">
                      {addon.isRented ? "Rented (24h)" : "Customer Keeps"}
                      {addon.requiresCustomInput !== "none" && (
                        <span className="ml-2 text-[#F3DE8A]">
                          · {addon.requiresCustomInput} input
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#F9F8F8] tabular-nums whitespace-nowrap">
                      +{formatINR(addon.price)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-[#DFDFE8] tabular-nums whitespace-nowrap">
                      {addon.stockCount} units
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          addon.isActive ? "text-emerald-400" : "text-[#A3A4BA]"
                        }`}
                      >
                        {addon.isActive ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          aria-label={`Edit ${addon.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#F3DE8A] cursor-pointer"
                          type="button"
                          onClick={() => openEdit(addon)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${addon.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                {form.id ? "Edit Add-On" : "Create Add-On / Prop"}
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
              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Add-On Title *
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Subtitle / Description
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  type="text"
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Price (₹)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Stock Count
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={0}
                    type="number"
                    value={form.stockCount}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stockCount: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Custom Input
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-2.5 text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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

              <div className="flex flex-wrap gap-5 text-xs text-[#DFDFE8]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isRented}
                    className="h-4 w-4 accent-[#F3DE8A]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isRented: e.target.checked }))
                    }
                  />
                  <span>Rented Prop (requires next-day pickup)</span>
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
                  <span>Active in Customizer</span>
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
                  {saving ? "Saving..." : "Save Add-On"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
