"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.03 // OCCASION TAXONOMY CRUD]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            CELEBRATION CATEGORIES
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Organize Wedding (Haldi, Mehendi, Sangeet), Corporate (Inauguration,
            Office Achievements), Personal (Baby Shower, Birthdays), and Custom
            categories.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={() => openCreate()}
        >
          <Plus className="h-4 w-4" />
          <span>NEW CATEGORY</span>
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

      {/* Search + Group Segmented Filter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#111111]">
        <div className="relative lg:col-span-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            aria-label="Search categories"
            className="h-11 w-full bg-white pl-10 pr-4 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:bg-[#F9F9F8] focus:outline-none"
            placeholder="SEARCH HALDI, MEHENDI, INAUGURATION, BABY SHOWER..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="lg:col-span-7 flex items-stretch overflow-x-auto divide-x divide-[#111111]">
          {(["All", ...CATEGORY_GROUPS] as const).map((group) => (
            <button
              key={group}
              className={`flex-1 h-11 px-3 font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap cursor-pointer ${
                groupFilter === group
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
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
      <div className="border border-[#111111] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#111111] bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                <th className="px-4 py-3.5 border-r border-zinc-800">ORDER</th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  CATEGORY &amp; DESCRIPTION
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  PARENT GROUP
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800 text-right">
                  STARTING PRICE
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  VISIBILITY
                </th>
                <th className="px-4 py-3.5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111111]">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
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
                    NO CATEGORIES MATCH THAT SEARCH.
                  </td>
                </tr>
              ) : (
                filtered.map((cat) => (
                  <tr
                    key={cat.id}
                    className="hover:bg-[#F9F9F8] transition-colors"
                  >
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] font-mono text-xs font-bold text-zinc-500 tabular-nums">
                      #{String(cat.displayOrder).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] max-w-md">
                      <p className="font-bold uppercase tracking-tight text-[#111111]">
                        {cat.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600 line-clamp-1">
                        {cat.description || `/${cat.slug}`}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                      <span className="border border-[#111111] bg-[#F9F9F8] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
                        {cat.group}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] text-right font-mono text-sm font-bold text-[#111111] tabular-nums whitespace-nowrap">
                      {formatINR(cat.startingPrice)}
                    </td>
                    <td className="px-4 py-3.5 border-r border-[#D4D4D8] whitespace-nowrap">
                      <button
                        className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                          cat.isActive
                            ? "bg-[#111111] text-white hover:bg-[#FF4D00]"
                            : "bg-zinc-200 text-zinc-700 hover:bg-[#111111] hover:text-white"
                        }`}
                        type="button"
                        onClick={() => void handleToggleActive(cat)}
                      >
                        {cat.isActive ? "VISIBLE" : "HIDDEN"}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex border border-[#111111] divide-x divide-[#111111]">
                        <button
                          aria-label={`Edit ${cat.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => openEdit(cat)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${cat.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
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
      <div className="border border-[#111111] bg-white">
        <div className="border-b border-[#111111] bg-[#F9F9F8] px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
          QUICK-START EVENT CATEGORY TEMPLATES
        </div>
        <div className="p-5 flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.name}
              className="inline-flex h-9 items-center gap-1.5 border border-[#111111] bg-white px-3 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              type="button"
              onClick={() => openCreate(preset)}
            >
              <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span>{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Create / Edit Category Modal */}
      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-lg border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                {form.id ? "EDIT CATEGORY" : "CREATE CELEBRATION CATEGORY"}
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
                  CATEGORY NAME *
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PARENT GROUP *
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    URL SLUG (AUTO IF BLANK)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="wedding-haldi-decor"
                    type="text"
                    value={form.slug}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    STARTING PRICE (₹)
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    DISPLAY ORDER
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  DESCRIPTION
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </label>

              <div className="flex flex-wrap items-center gap-6 font-mono text-xs uppercase text-[#111111]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    checked={form.isActive}
                    className="h-4 w-4 accent-[#FF4D00]"
                    type="checkbox"
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                  />
                  <span>ACTIVE ON STOREFRONT</span>
                </label>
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
                  <span>FEATURED OCCASION</span>
                </label>
              </div>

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
                      ? "UPDATE CATEGORY"
                      : "CREATE CATEGORY"}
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
              DELETE CATEGORY
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-zinc-700">
                Remove{" "}
                <strong className="uppercase text-[#111111]">
                  {deleteTarget.name}
                </strong>{" "}
                from your website navigation?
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
