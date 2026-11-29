"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
    if (!code) return { valid: false, message: "ENTER A PROMO CODE TO TEST." };
    if (!coupon) return { valid: false, message: `CODE "${code}" NOT FOUND.` };
    if (!coupon.isActive) {
      return { valid: false, message: `COUPON "${code}" IS CURRENTLY PAUSED.` };
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      return {
        valid: false,
        message: `COUPON "${code}" REACHED ITS USAGE LIMIT.`,
      };
    }
    if (
      coupon.applicableCategory !== "All Categories" &&
      simCategory !== "All Categories" &&
      coupon.applicableCategory !== simCategory
    ) {
      return {
        valid: false,
        message: `ONLY VALID FOR ${coupon.applicableCategory.toUpperCase()}.`,
      };
    }
    if (orderTotal < coupon.minOrderValue) {
      return {
        valid: false,
        message: `REQUIRES MINIMUM CART OF ${formatINR(coupon.minOrderValue)}.`,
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
      message: `APPLIES ${formatINR(finalDiscount)} OFF — FINAL PAYABLE ${formatINR(orderTotal - finalDiscount)}.`,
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.05 // PROMOTIONS ENGINE]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            COUPONS SYSTEM
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Manage percentage and flat ₹ promo codes, category eligibility,
            redemption caps, and expiry dates.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>CREATE COUPON</span>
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

      {/* Interactive Coupon Checkout Simulator */}
      <section className="border border-[#111111] bg-white">
        <div className="flex items-center gap-2 border-b border-[#111111] bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider">
          <Calculator className="h-4 w-4 text-[#FF4D00]" />
          <h2>LIVE COUPON DISCOUNT SIMULATOR</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#111111] border-b border-[#111111]">
          <label className="block p-4">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              COUPON CODE
            </span>
            <input
              className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              type="text"
              value={simCode}
              onChange={(e) => setSimCode(e.target.value.toUpperCase())}
            />
          </label>
          <label className="block p-4">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              CART SUBTOTAL (₹)
            </span>
            <input
              className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
              min={0}
              type="number"
              value={simAmount}
              onChange={(e) => setSimAmount(e.target.value)}
            />
          </label>
          <label className="block p-4">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              BOOKING CATEGORY
            </span>
            <select
              className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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

        <div className="bg-[#F9F9F8] px-5 py-3 font-mono text-xs font-bold uppercase tabular-nums">
          <span
            className={
              simulation.valid ? "text-emerald-700" : "text-[#FF4D00]"
            }
          >
            {simulation.message}
          </span>
        </div>
      </section>

      {/* Search */}
      <div className="relative max-w-md border border-[#111111] bg-white">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          aria-label="Search coupons"
          className="h-11 w-full bg-white pl-10 pr-4 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:bg-[#F9F9F8] focus:outline-none"
          placeholder="SEARCH PROMO CODE OR CATEGORY..."
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Coupons Table */}
      <div className="border border-[#111111] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#111111] bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  CODE &amp; RULE
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">DISCOUNT</th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  SCOPE &amp; MIN ORDER
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  REDEMPTIONS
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
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-10 text-center font-mono text-xs uppercase text-zinc-500"
                    colSpan={6}
                  >
                    NO COUPONS FOUND.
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
                      className="hover:bg-[#F9F9F8] transition-colors"
                    >
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                        <p className="font-mono text-sm font-black text-[#FF4D00] tracking-wider">
                          {cpn.code}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-600 max-w-xs truncate">
                          {cpn.description}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] font-mono whitespace-nowrap tabular-nums">
                        <p className="font-bold text-[#111111]">
                          {cpn.discountType === "percentage"
                            ? `${cpn.discountValue}% OFF`
                            : `${formatINR(cpn.discountValue)} FLAT`}
                        </p>
                        {cpn.discountType === "percentage" && (
                          <p className="text-[11px] text-zinc-500">
                            UP TO {formatINR(cpn.maxDiscount)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] text-xs">
                        <p className="font-bold uppercase text-[#111111]">
                          {cpn.applicableCategory}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                          MIN {formatINR(cpn.minOrderValue)} · EXP{" "}
                          {cpn.expiresAt}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-[#111111] tabular-nums">
                          {cpn.usedCount} / {cpn.usageLimit}
                        </p>
                        <div className="mt-1 h-2 w-24 border border-[#111111] bg-[#F9F9F8]">
                          <div
                            className="h-full bg-[#FF4D00]"
                            style={{ width: `${pctUsed}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                        <button
                          className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                            cpn.isActive
                              ? "bg-[#111111] text-white hover:bg-[#FF4D00]"
                              : "bg-zinc-200 text-zinc-700 hover:bg-[#111111] hover:text-white"
                          }`}
                          type="button"
                          onClick={() => void toggleActive(cpn)}
                        >
                          {cpn.isActive ? "ACTIVE" : "PAUSED"}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex border border-[#111111] divide-x divide-[#111111]">
                          <button
                            aria-label={`Edit ${cpn.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                            type="button"
                            onClick={() => openEdit(cpn)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label={`Delete ${cpn.code}`}
                            className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-lg border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                {form.id ? `EDIT COUPON ${form.code}` : "CREATE PROMO COUPON"}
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    COUPON CODE *
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="HALDI500"
                    required
                    type="text"
                    value={form.code}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        code: e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9_-]/g, ""),
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    DISCOUNT TYPE
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    {form.discountType === "percentage"
                      ? "DISCOUNT % (1–90)"
                      : "FLAT DISCOUNT (₹)"}
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    MIN ORDER VALUE (₹)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    MAX DISCOUNT CAP (₹)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums disabled:opacity-50"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    USAGE LIMIT
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                    min={1}
                    type="number"
                    value={form.usageLimit}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, usageLimit: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    APPLICABLE CATEGORY
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    EXPIRY DATE
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, expiresAt: e.target.value }))
                    }
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  INTERNAL / CHECKOUT DESCRIPTION
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  placeholder="e.g., Flat ₹500 off Wedding Haldi & Mehendi packages"
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </label>

              <label className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#111111] cursor-pointer">
                <input
                  checked={form.isActive}
                  className="h-4 w-4 accent-[#FF4D00]"
                  type="checkbox"
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                  }
                />
                <span>COUPON IS ACTIVE AND REDEEMABLE</span>
              </label>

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
                  {saving
                    ? "SAVING..."
                    : form.id
                      ? "UPDATE COUPON"
                      : "CREATE COUPON"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
        >
          <div className="w-full max-w-md border-2 border-[#111111] bg-white">
            <div className="bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              DELETE COUPON {deleteTarget.code}
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-zinc-700">
                Customers will no longer be able to apply this discount code at
                checkout.
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  className="h-10 border border-[#111111] bg-white px-4 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F9F9F8] cursor-pointer"
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                >
                  CANCEL
                </button>
                <button
                  className="h-10 bg-[#FF4D00] px-4 font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] cursor-pointer"
                  type="button"
                  onClick={() => void handleDelete(deleteTarget)}
                >
                  DELETE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
