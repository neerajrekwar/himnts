"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
import { Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type { AdminCategory, CategoryGroup } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

const CATEGORY_GROUPS: CategoryGroup[] = [
  "Wedding",
  "Personal",
  "Corporate",
  "Festive",
  "Custom",
];

const QUICK_PRESETS: {
  name: string;
  group: CategoryGroup;
  startingPrice: number;
  description: string;
}[] = [
  {
    name: "Inauguration & Ribbon Cutting",
    group: "Corporate",
    startingPrice: 3999,
    description:
      "Storefront entrance balloon arches, velvet ribbon-cutting stands, and welcome easels.",
  },
  {
    name: "Haldi Ceremony Decor",
    group: "Wedding",
    startingPrice: 4999,
    description:
      "Fresh marigold garlands, brass rings, and ivory drapes for home Haldi celebrations.",
  },
  {
    name: "Mehendi Lounge & Canopy",
    group: "Wedding",
    startingPrice: 5499,
    description:
      "Colorful drapes, gota hangings, swing seating, and floral accents for Mehendi.",
  },
  {
    name: "Office Achievement & Townhall",
    group: "Corporate",
    startingPrice: 4499,
    description:
      "Brand-palette balloon backdrops, milestone foil numbers, and team celebration walls.",
  },
  {
    name: "Housewarming (Griha Pravesh)",
    group: "Festive",
    startingPrice: 3499,
    description:
      "Fresh marigold & mango leaf entrance torans, floral urlis, and warm fairy lighting.",
  },
];

interface CategoryFormState {
  id?: string;
  name: string;
  slug: string;
  group: CategoryGroup;
  description: string;
  startingPrice: string;
  displayOrder: string;
  isActive: boolean;
  isFeatured: boolean;
}

const EMPTY_CATEGORY: CategoryFormState = {
  name: "",
  slug: "",
  group: "Wedding",
  description: "",
  startingPrice: "2999",
  displayOrder: "11",
  isActive: true,
  isFeatured: false,
};

export function CategoriesManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState<"All" | CategoryGroup>("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_CATEGORY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/categories");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/categories")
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((cat) => {
      const matchesQ =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        cat.group.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q);
      const matchesGroup = groupFilter === "All" || cat.group === groupFilter;
      return matchesQ && matchesGroup;
    });
  }, [items, search, groupFilter]);

  const openCreate = (preset?: (typeof QUICK_PRESETS)[number]) => {
    setForm({
      name: preset?.name ?? "",
      slug: "",
      group: preset?.group ?? "Wedding",
      description: preset?.description ?? "",
      startingPrice: String(preset?.startingPrice ?? 2999),
      displayOrder: String(items.length + 1),
      isActive: true,
      isFeatured: false,
    });
    setError("");
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setForm({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      group: cat.group,
      description: cat.description,
      startingPrice: String(cat.startingPrice),
      displayOrder: String(cat.displayOrder),
      isActive: cat.isActive,
      isFeatured: cat.isFeatured,
    });
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await adminFetch("/api/admin/resources/categories", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify({
          id: form.id,
          name: form.name,
          slug: form.slug,
          group: form.group,
          description: form.description,
          startingPrice: Number(form.startingPrice),
          displayOrder: Number(form.displayOrder),
          isActive: form.isActive,
          isFeatured: form.isFeatured,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save category.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        form.id
          ? `Updated category "${data.item.name}".`
          : `Added category "${data.item.name}".`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: AdminCategory) => {
    const res = await adminFetch("/api/admin/resources/categories", {
      method: "PUT",
      body: JSON.stringify({ id: cat.id, isActive: !cat.isActive }),
    });
    if (res.ok) {
      await loadData();
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    const res = await adminFetch(
      `/api/admin/resources/categories?id=${encodeURIComponent(cat.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setDeleteTarget(null);
      setFeedback(`Deleted category "${cat.name}".`);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">
            Occasion Taxonomy CRUD
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Celebration Categories
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Organize Wedding (Haldi, Mehendi, Sangeet), Corporate (Inauguration,
            Office Achievements), Personal (Baby Shower, Birthdays), and Custom
            categories.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={() => openCreate()}
        >
          <Plus className="h-4 w-4" />
          <span>New Category</span>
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

      {/* Search + Group Segmented Filter */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A4BA]" />
          <input
            aria-label="Search categories"
            className="h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#323347] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
            placeholder="Search Haldi, Mehendi, Inauguration, Baby Shower, Office..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#7E7F9A]/30 bg-[#323347] p-1">
          {(["All", ...CATEGORY_GROUPS] as const).map((group) => (
            <button
              key={group}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                groupFilter === group
                  ? "bg-[#7E7F9A]/25 text-[#F9F8F8]"
                  : "text-[#B5B6CA] hover:text-[#F9F8F8]"
              }`}
              type="button"
              onClick={() => setGroupFilter(group)}
            >
              {group}
            </button>
          ))}
        </div>
      </div>

      {/* Categories Table */}
      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                <th className="px-5 py-3.5">Order</th>
                <th className="px-4 py-3.5">Category &amp; Description</th>
                <th className="px-4 py-3.5">Parent Group</th>
                <th className="px-4 py-3.5 text-right">Starting Price</th>
                <th className="px-4 py-3.5">Visibility</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7E7F9A]/25">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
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
                    No categories match that search.
                  </td>
                </tr>
              ) : (
                filtered.map((cat) => (
                  <tr
                    key={cat.id}
                    className="transition-colors hover:bg-[#1F202E]"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs text-[#A3A4BA] tabular-nums">
                      #{String(cat.displayOrder).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-3.5 max-w-md">
                      <p className="font-semibold text-[#F9F8F8]">{cat.name}</p>
                      <p className="mt-0.5 text-xs text-[#B5B6CA] line-clamp-1">
                        {cat.description || `/${cat.slug}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="text-xs font-medium text-[#F3DE8A]">
                        {cat.group}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-[#F9F8F8] tabular-nums whitespace-nowrap">
                      {formatINR(cat.startingPrice)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        className={`text-xs font-semibold cursor-pointer hover:underline ${
                          cat.isActive ? "text-emerald-400" : "text-[#A3A4BA]"
                        }`}
                        type="button"
                        onClick={() => void handleToggleActive(cat)}
                      >
                        {cat.isActive ? "Visible" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          aria-label={`Edit ${cat.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#F3DE8A] hover:text-[#F9F8F8] cursor-pointer"
                          type="button"
                          onClick={() => openEdit(cat)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${cat.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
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

      {/* Quick Category Templates */}
      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-5 space-y-3">
        <p className="text-xs font-semibold text-[#DFDFE8]">
          Quick-Start Event Category Templates
        </p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.name}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#DFDFE8] hover:border-[#F3DE8A] hover:text-[#F9F8F8] cursor-pointer"
              type="button"
              onClick={() => openCreate(preset)}
            >
              <Plus className="h-3 w-3 text-[#F3DE8A]" />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Create / Edit Category Modal */}
      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-lg rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                {form.id ? "Edit Category" : "Create Celebration Category"}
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
              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Category Name *
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  placeholder="e.g., Haldi Ceremony, Inauguration, Office Achievement"
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Parent Group *
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    value={form.group}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        group: e.target.value as CategoryGroup,
                      }))
                    }
                  >
                    {CATEGORY_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    URL Slug (auto if blank)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="wedding-haldi-decor"
                    type="text"
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Starting Price (₹)
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={0}
                    type="number"
                    value={form.startingPrice}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        startingPrice: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Display Order
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                    min={1}
                    type="number"
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        displayOrder: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Description
                </span>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </label>

              <div className="flex items-center gap-6 text-xs text-[#DFDFE8]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isActive}
                    className="h-4 w-4 accent-[#F3DE8A]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                  />
                  <span>Active on storefront</span>
                </label>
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
                  <span>Highlight in Occasions Bento</span>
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
                  {saving ? "Saving..." : form.id ? "Update Category" : "Create Category"}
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
              Delete Category?
            </h2>
            <p className="text-sm text-[#B5B6CA]">
              Remove{" "}
              <strong className="text-[#F9F8F8]">{deleteTarget.name}</strong>{" "}
              from your website navigation?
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
