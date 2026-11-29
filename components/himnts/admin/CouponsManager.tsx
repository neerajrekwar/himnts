"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
import {
  Calculator,
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type {
  AdminCategory,
  AdminCoupon,
  CouponDiscountType,
} from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface CouponFormState {
  id?: string;
  code: string;
  description: string;
  discountType: CouponDiscountType;
  discountValue: string;
  minOrderValue: string;
  maxDiscount: string;
  usageLimit: string;
  applicableCategory: string;
  expiresAt: string;
  isActive: boolean;
}

const EMPTY_COUPON: CouponFormState = {
  code: "",
  description: "",
  discountType: "percentage",
  discountValue: "15",
  minOrderValue: "1999",
  maxDiscount: "750",
  usageLimit: "200",
  applicableCategory: "All Categories",
  expiresAt: "2026-12-31",
  isActive: true,
};

export function CouponsManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminCoupon[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Interactive Coupon Simulator
  const [simCode, setSimCode] = useState("WELCOME15");
  const [simAmount, setSimAmount] = useState("3499");
  const [simCategory, setSimCategory] = useState("All Categories");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CouponFormState>(EMPTY_COUPON);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCoupon | null>(null);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/coupons");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setCategories(data.categories ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/coupons")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setItems(data.items ?? []);
        setCategories(data.categories ?? []);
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
    return items.filter(
      (c) =>
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.applicableCategory.toLowerCase().includes(q)
    );
  }, [items, search]);

  const simulation = useMemo(() => {
    const code = simCode.trim().toUpperCase();
    const orderTotal = Math.max(0, Number(simAmount) || 0);
    const coupon = items.find((c) => c.code === code);
    if (!code) return { valid: false, message: "Enter a promo code to test." };
    if (!coupon) return { valid: false, message: `Code "${code}" not found.` };
    if (!coupon.isActive) {
      return { valid: false, message: `Coupon "${code}" is currently paused.` };
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      return { valid: false, message: `Coupon "${code}" reached its usage limit.` };
    }
    if (
      coupon.applicableCategory !== "All Categories" &&
      simCategory !== "All Categories" &&
      coupon.applicableCategory !== simCategory
    ) {
      return {
        valid: false,
        message: `Only valid for ${coupon.applicableCategory}.`,
      };
    }
    if (orderTotal < coupon.minOrderValue) {
      return {
        valid: false,
        message: `Requires minimum cart of ${formatINR(coupon.minOrderValue)}.`,
      };
    }

    const rawDiscount =
      coupon.discountType === "flat"
        ? coupon.discountValue
        : Math.round((orderTotal * coupon.discountValue) / 100);
    const finalDiscount = Math.min(rawDiscount, coupon.maxDiscount, orderTotal);

    return {
      valid: true,
      discount: finalDiscount,
      finalPayable: orderTotal - finalDiscount,
      message: `Applies ${formatINR(finalDiscount)} off — Final payable ${formatINR(orderTotal - finalDiscount)}.`,
    };
  }, [items, simCode, simAmount, simCategory]);

  const openCreate = () => {
    setForm(EMPTY_COUPON);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (cpn: AdminCoupon) => {
    setForm({
      id: cpn.id,
      code: cpn.code,
      description: cpn.description,
      discountType: cpn.discountType,
      discountValue: String(cpn.discountValue),
      minOrderValue: String(cpn.minOrderValue),
      maxDiscount: String(cpn.maxDiscount),
      usageLimit: String(cpn.usageLimit),
      applicableCategory: cpn.applicableCategory,
      expiresAt: cpn.expiresAt,
      isActive: cpn.isActive,
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await adminFetch("/api/admin/resources/coupons", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify({
          id: form.id,
          code: form.code,
          description: form.description,
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minOrderValue: Number(form.minOrderValue),
          maxDiscount: Number(form.maxDiscount),
          usageLimit: Number(form.usageLimit),
          applicableCategory: form.applicableCategory,
          expiresAt: form.expiresAt,
          isActive: form.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save coupon.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        form.id
          ? `Updated coupon "${data.item.code}".`
          : `Created coupon "${data.item.code}".`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cpn: AdminCoupon) => {
    const res = await adminFetch("/api/admin/resources/coupons", {
      method: "PUT",
      body: JSON.stringify({ id: cpn.id, isActive: !cpn.isActive }),
    });
    if (res.ok) await loadData();
  };

  const handleDelete = async (cpn: AdminCoupon) => {
    const res = await adminFetch(
      `/api/admin/resources/coupons?id=${encodeURIComponent(cpn.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setDeleteTarget(null);
      setFeedback(`Deleted coupon "${cpn.code}".`);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">
            Promotions Engine
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Coupons System
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Manage percentage and flat ₹ promo codes, category eligibility,
            redemption caps, and expiry dates.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>Create Coupon</span>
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

      {/* Interactive Coupon Checkout Simulator */}
      <section className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-[#F3DE8A]" />
          <h2 className="text-sm font-semibold text-[#F9F8F8]">
            Live Coupon Discount Simulator
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-[11px] font-medium text-[#B5B6CA]">
              Coupon Code
            </span>
            <input
              className="mt-1 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm uppercase text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
              type="text"
              value={simCode}
              onChange={(e) => setSimCode(e.target.value.toUpperCase())}
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium text-[#B5B6CA]">
              Cart Subtotal (₹)
            </span>
            <input
              className="mt-1 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
              min={0}
              type="number"
              value={simAmount}
              onChange={(e) => setSimAmount(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="text-[11px] font-medium text-[#B5B6CA]">
              Booking Category
            </span>
            <select
              className="mt-1 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
              value={simCategory}
              onChange={(e) => setSimCategory(e.target.value)}
            >
              <option value="All Categories">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p
          className={`text-xs font-medium tabular-nums ${
            simulation.valid ? "text-emerald-400" : "text-[#F3DE8A]"
          }`}
        >
          {simulation.message}
        </p>
      </section>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A4BA]" />
        <input
          aria-label="Search coupons"
          className="h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#323347] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
          placeholder="Search promo code or category..."
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Coupons Table */}
      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                <th className="px-5 py-3.5">Code &amp; Rule</th>
                <th className="px-4 py-3.5">Discount</th>
                <th className="px-4 py-3.5">Scope &amp; Min Order</th>
                <th className="px-4 py-3.5">Redemptions</th>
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
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-10 text-center text-sm text-[#B5B6CA]"
                    colSpan={6}
                  >
                    No coupons found.
                  </td>
                </tr>
              ) : (
                filtered.map((cpn) => {
                  const pctUsed = Math.min(
                    100,
                    Math.round((cpn.usedCount / Math.max(1, cpn.usageLimit)) * 100)
                  );
                  return (
                    <tr
                      key={cpn.id}
                      className="transition-colors hover:bg-[#1F202E]"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-sm font-bold text-[#F3DE8A] tracking-wide">
                          {cpn.code}
                        </p>
                        <p className="mt-0.5 text-xs text-[#B5B6CA] max-w-xs truncate">
                          {cpn.description}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-mono whitespace-nowrap tabular-nums">
                        <p className="font-semibold text-[#F9F8F8]">
                          {cpn.discountType === "percentage"
                            ? `${cpn.discountValue}% OFF`
                            : `${formatINR(cpn.discountValue)} FLAT`}
                        </p>
                        {cpn.discountType === "percentage" && (
                          <p className="text-[11px] text-[#A3A4BA]">
                            Up to {formatINR(cpn.maxDiscount)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <p className="text-[#DFDFE8]">
                          {cpn.applicableCategory}
                        </p>
                        <p className="font-mono text-[11px] text-[#A3A4BA] tabular-nums">
                          Min {formatINR(cpn.minOrderValue)} · Exp {cpn.expiresAt}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono text-xs text-[#F9F8F8] tabular-nums">
                          {cpn.usedCount} / {cpn.usageLimit}
                        </p>
                        <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-[#272838]">
                          <div
                            className="h-full rounded-full bg-[#F3DE8A]"
                            style={{ width: `${pctUsed}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          className={`text-xs font-semibold cursor-pointer hover:underline ${
                            cpn.isActive ? "text-emerald-400" : "text-[#A3A4BA]"
                          }`}
                          type="button"
                          onClick={() => void toggleActive(cpn)}
                        >
                          {cpn.isActive ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            aria-label={`Edit ${cpn.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#F3DE8A] cursor-pointer"
                            type="button"
                            onClick={() => openEdit(cpn)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label={`Delete ${cpn.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
                            type="button"
                            onClick={() => setDeleteTarget(cpn)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-lg rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                {form.id ? `Edit Coupon ${form.code}` : "Create Promo Coupon"}
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:text-[#F9F8F8] cursor-pointer"
                type="button"
                onClick={() => setModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form className="p-6 space-y-4" onSubmit={handleSave}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Coupon Code *
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm uppercase text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="HALDI500"
                    required
                    type="text"
                    value={form.code}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Discount Type
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    value={form.discountType}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        discountType: e.target.value as CouponDiscountType,
                      }))
                    }
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    {form.discountType === "percentage"
                      ? "Discount % (1–90)"
                      : "Flat Discount (₹)"}
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={1}
                    required
                    type="number"
                    value={form.discountValue}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        discountValue: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Min Order Value (₹)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={0}
                    type="number"
                    value={form.minOrderValue}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        minOrderValue: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Max Discount Cap (₹)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    disabled={form.discountType === "flat"}
                    min={1}
                    type="number"
                    value={
                      form.discountType === "flat"
                        ? form.discountValue
                        : form.maxDiscount
                    }
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        maxDiscount: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Usage Limit
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={1}
                    type="number"
                    value={form.usageLimit}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, usageLimit: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Applicable Category
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    value={form.applicableCategory}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        applicableCategory: e.target.value,
                      }))
                    }
                  >
                    <option value="All Categories">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Expiry Date
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#F9F8F8] [color-scheme:dark] focus:border-[#F3DE8A] focus:outline-none"
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expiresAt: e.target.value }))
                    }
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Internal / Checkout Description
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  placeholder="e.g., Flat ₹500 off Wedding Haldi & Mehendi packages"
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-[#DFDFE8] cursor-pointer">
                <input
                  checked={form.isActive}
                  className="h-4 w-4 accent-[#F3DE8A]"
                  type="checkbox"
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                />
                <span>Coupon is active and redeemable</span>
              </label>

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
                  {saving ? "Saving..." : form.id ? "Update Coupon" : "Create Coupon"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F9F8F8]">
              Delete Coupon {deleteTarget.code}?
            </h2>
            <p className="text-sm text-[#B5B6CA]">
              Customers will no longer be able to apply this discount code at
              checkout.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                className="h-9 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#DFDFE8] cursor-pointer"
                type="button"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                className="h-9 rounded-xl bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B] cursor-pointer"
                type="button"
                onClick={() => void handleDelete(deleteTarget)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
