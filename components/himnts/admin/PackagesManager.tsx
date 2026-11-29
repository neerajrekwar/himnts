"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">Catalog CRUD</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Decoration Packages
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Create, price, update, and publish celebration packages across all
            Himnts categories.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>Add Package</span>
        </Button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" />
            {feedback}
          </span>
          <button
            aria-label="Dismiss message"
            className="text-emerald-200 hover:text-white cursor-pointer"
            type="button"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A4BA]" />
          <input
            aria-label="Search packages"
            className="h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#323347] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
            placeholder="Search by package title, slug, or category..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter by category"
          className="h-10 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] px-3.5 text-xs font-medium text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories ({items.length})</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] p-1">
          {(["All", "Active", "Draft", "Archived"] as const).map((status) => (
            <button
              key={status}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === status
                  ? "bg-[#7E7F9A]/25 text-[#F9F8F8]"
                  : "text-[#B5B6CA] hover:text-[#F9F8F8]"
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
      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                <th className="px-5 py-3.5">Package</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5 text-right">Price / MRP</th>
                <th className="px-4 py-3.5">Setup &amp; SLA</th>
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
                    className="px-5 py-12 text-center text-sm text-[#B5B6CA]"
                    colSpan={6}
                  >
                    No packages match your filters.{" "}
                    <button
                      className="text-[#F3DE8A] underline cursor-pointer"
                      type="button"
                      onClick={openCreate}
                    >
                      Create your first package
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
                      className="transition-colors hover:bg-[#1F202E]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F9F8F8]">
                            {pkg.title}
                          </span>
                          {pkg.isFeatured && (
                            <Star
                              aria-label="Featured package"
                              className="h-3.5 w-3.5 fill-[#F3DE8A] text-[#F3DE8A] shrink-0"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-[#A3A4BA]">
                          /packages/{pkg.slug} · {pkg.highlights.length} inclusions
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#DFDFE8]">
                        {pkg.categoryName}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                        <p className="font-semibold text-[#F9F8F8]">
                          {formatINR(pkg.price)}
                        </p>
                        <p className="text-[11px] text-[#A3A4BA]">
                          <span className="line-through">{formatINR(pkg.mrp)}</span>
                          {discountPct > 0 && (
                            <span className="ml-1.5 text-[#F3DE8A]">
                              -{discountPct}%
                            </span>
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                        <p className="text-[#DFDFE8]">{pkg.duration}</p>
                        <p className="text-[11px] text-[#A3A4BA]">
                          {pkg.sameDayEligible ? "Same-day ready" : "24h advance"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          className={`text-xs font-semibold cursor-pointer hover:underline ${
                            pkg.status === "Active"
                              ? "text-emerald-400"
                              : pkg.status === "Draft"
                                ? "text-[#F3DE8A]"
                                : "text-[#A3A4BA]"
                          }`}
                          title="Click to toggle Active / Draft"
                          type="button"
                          onClick={() => void toggleStatusQuick(pkg)}
                        >
                          {pkg.status}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            aria-label={`Edit ${pkg.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#F3DE8A] hover:text-[#F9F8F8] cursor-pointer"
                            type="button"
                            onClick={() => openEdit(pkg)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label={`Delete ${pkg.title}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                {form.id ? "Edit Decoration Package" : "Create New Package"}
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:text-[#F9F8F8] cursor-pointer"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Package Title *
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Category *
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Status
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Selling Price (₹) *
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Strike-through MRP (₹)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Setup Duration
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="e.g., 60–75 mins"
                    type="text"
                    value={form.duration}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, duration: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Space Required
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                <span className="text-xs font-medium text-[#DFDFE8]">
                  What&apos;s Included (one item per line)
                </span>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Short Description
                </span>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  placeholder="Describe the vibe, ideal room setting, and styling materials..."
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </label>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-[#DFDFE8]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isFeatured}
                    className="h-4 w-4 accent-[#F3DE8A]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isFeatured: e.target.checked,
                      }))
                    }
                  />
                  <span>Feature on Home Trending Grid</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.sameDayEligible}
                    className="h-4 w-4 accent-[#F3DE8A]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sameDayEligible: e.target.checked,
                      }))
                    }
                  />
                  <span>Eligible for 90-Min Same-Day Express</span>
                </label>
              </div>

              {error && (
                <p className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-3.5 py-2 text-xs text-[#F5B7AD]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 border-t border-[#7E7F9A]/30 pt-4">
                <button
                  className="h-10 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#DFDFE8] hover:text-[#F9F8F8] cursor-pointer"
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                >
                  Cancel
                </button>
                <Button
                  className="h-10 rounded-xl bg-[#EB9486] px-5 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B]"
                  isDisabled={saving}
                  type="submit"
                >
                  {saving
                    ? "Saving..."
                    : form.id
                      ? "Save Package Changes"
                      : "Create Package"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F9F8F8]">
              Delete Package?
            </h2>
            <p className="text-sm text-[#B5B6CA]">
              Are you sure you want to permanently delete{" "}
              <strong className="text-[#F9F8F8]">{deleteTarget.title}</strong>?
              This action cannot be undone.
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
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
