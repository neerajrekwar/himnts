"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type {
  AdminCategory,
  AdminPackage,
  PackageStatus,
} from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface PackageFormState {
  id?: string;
  title: string;
  slug: string;
  categoryId: string;
  price: string;
  mrp: string;
  duration: string;
  spaceRequired: string;
  highlightsText: string;
  description: string;
  status: PackageStatus;
  isFeatured: boolean;
  sameDayEligible: boolean;
}

const EMPTY_FORM: PackageFormState = {
  title: "",
  slug: "",
  categoryId: "cat-birthday",
  price: "2499",
  mrp: "3200",
  duration: "60–75 mins",
  spaceRequired: "8ft x 8ft wall",
  highlightsText:
    "150 Metallic & Chrome Balloons\nWarm LED Backdrop Lighting\nWall-Safe 3M Adhesive Guarantee",
  description: "",
  status: "Active",
  isFeatured: false,
  sameDayEligible: true,
};

export function PackagesManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminPackage[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"All" | PackageStatus>("All");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState<PackageFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminPackage | null>(null);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/packages");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
      setCategories(data.categories ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/packages")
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
    return items.filter((pkg) => {
      const matchesQ =
        !q ||
        pkg.title.toLowerCase().includes(q) ||
        pkg.categoryName.toLowerCase().includes(q) ||
        pkg.slug.toLowerCase().includes(q);
      const matchesCat =
        categoryFilter === "all" || pkg.categoryId === categoryFilter;
      const matchesStatus =
        statusFilter === "All" || pkg.status === statusFilter;
      return matchesQ && matchesCat && matchesStatus;
    });
  }, [items, search, categoryFilter, statusFilter]);

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? "cat-birthday",
    });
    setError("");
    setDrawerOpen(true);
  };

  const openEdit = (pkg: AdminPackage) => {
    setForm({
      id: pkg.id,
      title: pkg.title,
      slug: pkg.slug,
      categoryId: pkg.categoryId,
      price: String(pkg.price),
      mrp: String(pkg.mrp),
      duration: pkg.duration,
      spaceRequired: pkg.spaceRequired,
      highlightsText: pkg.highlights.join("\n"),
      description: pkg.description,
      status: pkg.status,
      isFeatured: pkg.isFeatured,
      sameDayEligible: pkg.sameDayEligible,
    });
    setError("");
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        id: form.id,
        title: form.title,
        slug: form.slug,
        categoryId: form.categoryId,
        price: Number(form.price),
        mrp: Number(form.mrp),
        duration: form.duration,
        spaceRequired: form.spaceRequired,
        highlights: form.highlightsText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        description: form.description,
        status: form.status,
        isFeatured: form.isFeatured,
        sameDayEligible: form.sameDayEligible,
      };
      const res = await adminFetch("/api/admin/resources/packages", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save package.");
        return;
      }
      setDrawerOpen(false);
      setFeedback(
        form.id
          ? `Updated "${data.item.title}".`
          : `Created package "${data.item.title}".`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: AdminPackage) => {
    const res = await adminFetch(
      `/api/admin/resources/packages?id=${encodeURIComponent(pkg.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setDeleteTarget(null);
      setFeedback(`Deleted "${pkg.title}".`);
      await loadData();
    }
  };

  const toggleStatusQuick = async (pkg: AdminPackage) => {
    const nextStatus: PackageStatus = pkg.status === "Active" ? "Draft" : "Active";
    const res = await adminFetch("/api/admin/resources/packages", {
      method: "PUT",
      body: JSON.stringify({ id: pkg.id, status: nextStatus }),
    });
    if (res.ok) {
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.02 // CATALOG CRUD]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            DECORATION PACKAGES
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Create, price, update, and publish celebration packages across all
            Himnts categories.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>ADD PACKAGE</span>
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between border border-[#111111] bg-white px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111]">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-[#FF4D00]" />
            {feedback}
          </span>
          <button
            aria-label="Dismiss message"
            className="text-zinc-500 hover:text-[#111111] cursor-pointer"
            type="button"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-12 border border-[#111111] bg-white divide-y md:divide-y-0 md:divide-x divide-[#111111]">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            aria-label="Search packages"
            className="h-11 w-full bg-white pl-10 pr-4 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:bg-[#F9F9F8] focus:outline-none"
            placeholder="SEARCH PACKAGE TITLE, SLUG, OR CATEGORY..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter by category"
          className="h-11 md:col-span-3 bg-white px-3.5 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-[#F9F9F8] focus:outline-none cursor-pointer"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">ALL CATEGORIES ({items.length})</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="md:col-span-4 flex items-stretch divide-x divide-[#111111]">
          {(["All", "Active", "Draft", "Archived"] as const).map((status) => (
            <button
              key={status}
              className={`flex-1 h-11 px-2 font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === status
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
              }`}
              type="button"
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Packages Data Grid */}
      <div className="border border-[#111111] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#111111] bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                <th className="px-4 py-3.5 border-r border-zinc-800">PACKAGE</th>
                <th className="px-4 py-3.5 border-r border-zinc-800">CATEGORY</th>
                <th className="px-4 py-3.5 border-r border-zinc-800 text-right">
                  PRICE / MRP
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  SETUP &amp; SLA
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
                    className="px-5 py-12 text-center font-mono text-xs uppercase text-zinc-500"
                    colSpan={6}
                  >
                    NO PACKAGES MATCH YOUR FILTERS.{" "}
                    <button
                      className="font-bold text-[#FF4D00] underline cursor-pointer"
                      type="button"
                      onClick={openCreate}
                    >
                      CREATE FIRST PACKAGE
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((pkg) => {
                  const discountPct =
                    pkg.mrp > pkg.price
                      ? Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100)
                      : 0;
                  return (
                    <tr
                      key={pkg.id}
                      className="hover:bg-[#F9F9F8] transition-colors"
                    >
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold uppercase tracking-tight text-[#111111]">
                            {pkg.title}
                          </span>
                          {pkg.isFeatured && (
                            <Star
                              aria-label="Featured package"
                              className="h-3.5 w-3.5 fill-[#FF4D00] text-[#FF4D00] shrink-0"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                          /packages/{pkg.slug} · {pkg.highlights.length}{" "}
                          INCLUSIONS
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] font-mono text-xs uppercase text-zinc-700">
                        {pkg.categoryName}
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] text-right font-mono tabular-nums whitespace-nowrap">
                        <p className="font-bold text-[#111111]">
                          {formatINR(pkg.price)}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          <span className="line-through">
                            {formatINR(pkg.mrp)}
                          </span>
                          {discountPct > 0 && (
                            <span className="ml-1.5 font-bold text-[#FF4D00]">
                              -{discountPct}%
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap font-mono text-xs">
                        <p className="text-[#111111] font-bold">{pkg.duration}</p>
                        <p className="text-[10px] uppercase text-zinc-500">
                          {pkg.sameDayEligible ? "SAME-DAY READY" : "24H ADVANCE"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                        <button
                          className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                            pkg.status === "Active"
                              ? "bg-[#111111] text-white hover:bg-[#FF4D00]"
                              : pkg.status === "Draft"
                                ? "border border-[#FF4D00] text-[#FF4D00] hover:bg-[#FF4D00] hover:text-white"
                                : "bg-zinc-200 text-zinc-700"
                          }`}
                          title="Click to toggle Active / Draft"
                          type="button"
                          onClick={() => void toggleStatusQuick(pkg)}
                        >
                          {pkg.status}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex border border-[#111111] divide-x divide-[#111111]">
                          <button
                            aria-label={`Edit ${pkg.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                            type="button"
                            onClick={() => openEdit(pkg)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label={`Delete ${pkg.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                            type="button"
                            onClick={() => setDeleteTarget(pkg)}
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

      {/* Create / Update Package Modal */}
      {drawerOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-2xl border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                {form.id ? "EDIT DECORATION PACKAGE" : "CREATE NEW PACKAGE"}
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center border border-zinc-700 text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] cursor-pointer"
                type="button"
                onClick={() => setDrawerOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="max-h-[80vh] overflow-y-auto p-6 space-y-4"
              onSubmit={handleSave}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PACKAGE TITLE *
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="e.g., Royal Marigold Haldi Backdrop"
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
                    CATEGORY *
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, categoryId: e.target.value }))
                    }
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} ({cat.group})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    STATUS
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as PackageStatus,
                      }))
                    }
                  >
                    <option value="Active">Active (Live on Storefront)</option>
                    <option value="Draft">Draft (Hidden)</option>
                    <option value="Archived">Archived</option>
                  </select>
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    SELLING PRICE (₹) *
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                    min={99}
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
                    STRIKE-THROUGH MRP (₹)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                    min={99}
                    required
                    type="number"
                    value={form.mrp}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, mrp: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    SETUP DURATION
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="e.g., 60–75 mins"
                    type="text"
                    value={form.duration}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, duration: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    SPACE REQUIRED
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="e.g., 8ft x 8ft wall"
                    type="text"
                    value={form.spaceRequired}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        spaceRequired: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  WHAT&apos;S INCLUDED (ONE ITEM PER LINE)
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  rows={4}
                  value={form.highlightsText}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      highlightsText: e.target.value,
                    }))
                  }
                />
              </label>

              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  SHORT DESCRIPTION
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  placeholder="Describe the vibe, ideal room setting, and styling materials..."
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </label>

              <div className="flex flex-wrap items-center gap-6 pt-1 font-mono text-xs uppercase text-[#111111]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isFeatured}
                    className="h-4 w-4 accent-[#FF4D00]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isFeatured: e.target.checked,
                      }))
                    }
                  />
                  <span>FEATURE ON HOME GRID</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.sameDayEligible}
                    className="h-4 w-4 accent-[#FF4D00]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sameDayEligible: e.target.checked,
                      }))
                    }
                  />
                  <span>90-MIN EXPRESS ELIGIBLE</span>
                </label>
              </div>

              {error && (
                <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2 font-mono text-xs font-bold text-[#FF4D00]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-[#111111] pt-4">
                <button
                  className="h-10 border border-[#111111] bg-white px-5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F9F9F8] cursor-pointer"
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                >
                  CANCEL
                </button>
                <button
                  className="h-10 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
                  disabled={saving}
                  type="submit"
                >
                  {saving
                    ? "SAVING..."
                    : form.id
                      ? "SAVE CHANGES"
                      : "CREATE PACKAGE"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
        >
          <div className="w-full max-w-md border-2 border-[#111111] bg-white">
            <div className="bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              CONFIRM PERMANENT DELETION
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-zinc-700">
                Permanently delete{" "}
                <strong className="uppercase text-[#111111]">
                  {deleteTarget.title}
                </strong>
                ? This action cannot be undone.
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
                  DELETE PERMANENTLY
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
