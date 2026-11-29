"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownUp,
  ArrowUpRight,
  Layers,
  Search,
  Sparkles,
  Zap,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import {
  SwissBookingModal,
  SwissTrackModal,
} from "@/components/himnts/SwissModals";
import {
  INITIAL_TRACKED_ORDERS,
  formatINR,
  type SwissSetupSpec,
  type TrackedOrder,
} from "@/data/himnts-catalog";
import type { CategoryGroup } from "@/lib/admin-types";
import type {
  CatalogCategoryItem,
  CatalogPackageItem,
} from "@/lib/catalog-view";

interface CatalogDirectoryProps {
  categories: CatalogCategoryItem[];
  packages: CatalogPackageItem[];
}

const GROUP_ORDER: CategoryGroup[] = [
  "Personal",
  "Wedding",
  "Corporate",
  "Festive",
  "Custom",
];

type SortOrder = "default" | "price-asc" | "price-desc";

function toModalSpec(pkg: CatalogPackageItem): SwissSetupSpec {
  return {
    id: pkg.id,
    packageSlug: pkg.slug,
    sku: pkg.sku,
    setupTime: pkg.duration.toUpperCase(),
    photoTag: pkg.photoTag,
    title: pkg.title.toUpperCase(),
    occasion: pkg.occasion,
    specs: [
      pkg.highlights[0] || "Curated Balloon & Prop Setup",
      pkg.highlights[1] || "Wall-Safe 3M Mounting",
      pkg.highlights[2] || `Footprint: ${pkg.spaceRequired}`,
      pkg.sameDayEligible ? "90-Min Express Eligible" : "Scheduled Slot Setup",
    ],
    price: pkg.price,
    mrp: pkg.mrp,
    isExpress90: pkg.sameDayEligible,
    isCandlelight:
      pkg.title.toLowerCase().includes("candle") ||
      pkg.description.toLowerCase().includes("candle"),
    isCustomNeon:
      pkg.title.toLowerCase().includes("neon") ||
      pkg.description.toLowerCase().includes("neon"),
    image: pkg.image,
    imageAlt: pkg.imageAlt,
  };
}

export function CatalogDirectory({
  categories,
  packages,
}: CatalogDirectoryProps) {
  const [selectedGroup, setSelectedGroup] = useState<"ALL" | CategoryGroup>(
    "ALL"
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expressOnly, setExpressOnly] = useState(false);
  const [under3000Only, setUnder3000Only] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");

  const [orders, setOrders] = useState<Record<string, TrackedOrder>>(
    INITIAL_TRACKED_ORDERS
  );
  const [bookingModal, setBookingModal] = useState<{
    open: boolean;
    setup: SwissSetupSpec | null;
    key: number;
  }>({ open: false, setup: null, key: 0 });
  const [trackModal, setTrackModal] = useState<{
    open: boolean;
    orderId: string;
    key: number;
  }>({ open: false, orderId: "HMT-4821", key: 0 });

  const openConfigureModal = (pkg: CatalogPackageItem | null) => {
    setBookingModal((prev) => ({
      open: true,
      setup: pkg ? toModalSpec(pkg) : null,
      key: prev.key + 1,
    }));
  };

  const openTrackModal = (orderId = "HMT-4821") => {
    setTrackModal((prev) => ({
      open: true,
      orderId,
      key: prev.key + 1,
    }));
  };

  const availableGroups = useMemo(() => {
    const present = new Set<CategoryGroup>([
      ...categories.map((c) => c.group),
      ...packages.map((p) => p.group),
    ]);
    return GROUP_ORDER.filter((g) => present.has(g));
  }, [categories, packages]);

  const packagesCountByCategory = useMemo(() => {
    const map = new Map<string, number>();
    packages.forEach((pkg) => {
      map.set(pkg.categoryId, (map.get(pkg.categoryId) ?? 0) + 1);
    });
    return map;
  }, [packages]);

  const packagesCountByGroup = useMemo(() => {
    const map = new Map<CategoryGroup, number>();
    packages.forEach((pkg) => {
      map.set(pkg.group, (map.get(pkg.group) ?? 0) + 1);
    });
    return map;
  }, [packages]);

  const visibleCategoriesForSelect = useMemo(() => {
    if (selectedGroup === "ALL") return categories;
    return categories.filter((cat) => cat.group === selectedGroup);
  }, [categories, selectedGroup]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = packages.filter((pkg) => {
      if (selectedGroup !== "ALL" && pkg.group !== selectedGroup) return false;
      if (
        selectedCategoryId !== "ALL" &&
        pkg.categoryId !== selectedCategoryId
      ) {
        return false;
      }
      if (expressOnly && !pkg.sameDayEligible) return false;
      if (under3000Only && pkg.price >= 3000) return false;
      if (featuredOnly && !pkg.isFeatured) return false;

      if (q) {
        const haystack = [
          pkg.title,
          pkg.sku,
          pkg.categoryName,
          pkg.group,
          pkg.description,
          ...pkg.highlights,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [
    packages,
    selectedGroup,
    selectedCategoryId,
    expressOnly,
    under3000Only,
    featuredOnly,
    searchQuery,
    sortOrder,
  ]);

  const hasActiveFilters =
    selectedGroup !== "ALL" ||
    selectedCategoryId !== "ALL" ||
    searchQuery.trim().length > 0 ||
    expressOnly ||
    under3000Only ||
    featuredOnly;

  const groupedSections = useMemo(() => {
    const pkgsByCategory = new Map<string, CatalogPackageItem[]>();
    filteredPackages.forEach((pkg) => {
      const existing = pkgsByCategory.get(pkg.categoryId) ?? [];
      existing.push(pkg);
      pkgsByCategory.set(pkg.categoryId, existing);
    });

    const targetCategories = categories.filter((cat) => {
      if (selectedGroup !== "ALL" && cat.group !== selectedGroup) return false;
      if (selectedCategoryId !== "ALL" && cat.id !== selectedCategoryId) {
        return false;
      }
      const items = pkgsByCategory.get(cat.id) ?? [];
      if (hasActiveFilters && items.length === 0) return false;
      return true;
    });

    return targetCategories.map((cat) => ({
      category: cat,
      items: pkgsByCategory.get(cat.id) ?? [],
    }));
  }, [
    categories,
    filteredPackages,
    selectedGroup,
    selectedCategoryId,
    hasActiveFilters,
  ]);

  const resetFilters = () => {
    setSelectedGroup("ALL");
    setSelectedCategoryId("ALL");
    setSearchQuery("");
    setExpressOnly(false);
    setUnder3000Only(false);
    setFeaturedOnly(false);
    setSortOrder("default");
  };

  const handleSelectCategoryCard = (category: CatalogCategoryItem) => {
    setSelectedGroup(category.group);
    setSelectedCategoryId(category.id);
    const el = document.getElementById(`cat-${category.slug}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] selection:bg-[#FF4D00] selection:text-white">
      <SwissSubHeader />

      {/* 1. ARCHITECTURAL CATALOG HEADER & SUMMARY METRICS */}
      <section className="border-b border-[#111111] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.CATALOG // TYPES &amp; CATEGORY DIRECTORY]
            </p>
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              ALL DECORATION TYPES &amp; CATEGORY PACKAGES.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-600 leading-relaxed">
              Systematic index of every Himnts celebration type—Personal
              milestones, intimate Wedding ceremonies, Corporate openings, and
              Custom neon backdrops—grouped cleanly by category with upfront
              pricing.
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 divide-x divide-y divide-[#111111] font-mono bg-[#F9F9F8]">
            <div className="p-5 flex flex-col justify-between">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                DECOR TYPES
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#111111] tabular-nums">
                {availableGroups.length}
              </span>
            </div>
            <div className="p-5 flex flex-col justify-between">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                CATEGORIES
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#111111] tabular-nums">
                {categories.length}
              </span>
            </div>
            <div className="p-5 flex flex-col justify-between">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                ACTIVE PACKAGES
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#FF4D00] tabular-nums">
                {packages.length}
              </span>
            </div>
            <div className="p-5 flex flex-col justify-between bg-[#111111] text-white">
              <span className="text-[10px] uppercase tracking-wider text-zinc-400">
                EXPRESS SLA
              </span>
              <span className="text-lg sm:text-xl font-black uppercase">
                90-MIN NCR
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TYPE & CATEGORY INDEX MATRIX (QUICK JUMP BY TYPE) */}
      <section
        aria-label="Category index by celebration type"
        className="border-b border-[#111111] bg-[#F9F9F8]"
      >
        <div className="border-b border-[#111111] bg-[#111111] text-white px-6 py-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-2">
            <Layers className="h-3.5 w-3.5 text-[#FF4D00]" />
            <span>CATEGORY INDEX BY TYPE ({categories.length})</span>
          </span>
          <span className="text-zinc-400">
            CLICK ANY CATEGORY TO FILTER PACKAGES BELOW
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 bg-[#111111] gap-[1px]">
          {categories.map((cat, idx) => {
            const count = packagesCountByCategory.get(cat.id) ?? 0;
            const isSelected = selectedCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                className={`text-left p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                  isSelected
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                }`}
                type="button"
                onClick={() =>
                  isSelected
                    ? setSelectedCategoryId("ALL")
                    : handleSelectCategoryCard(cat)
                }
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
                    <span className="text-[#FF4D00]">
                      {String(idx + 1).padStart(2, "0")} {"//"} {cat.group}
                    </span>
                    <span
                      className={
                        isSelected ? "text-zinc-300" : "text-zinc-500"
                      }
                    >
                      {count} {count === 1 ? "PKG" : "PKGS"}
                    </span>
                  </div>
                  <h2 className="text-sm font-black uppercase tracking-tight leading-snug">
                    {cat.name}
                  </h2>
                </div>
                <div className="flex items-center justify-between font-mono text-[11px] uppercase pt-2 border-t border-zinc-200/70">
                  <span
                    className={
                      isSelected ? "text-zinc-300" : "text-zinc-500"
                    }
                  >
                    FROM {formatINR(cat.startingPrice)}
                  </span>
                  <span className="font-bold text-[#FF4D00]">
                    {isSelected ? "ACTIVE [×]" : "VIEW →"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. STICKY FILTER & SEARCH TOOLBAR */}
      <section aria-label="Filter catalog by type, category, and price">
        <div className="sticky top-14 z-30 border-b border-[#111111] bg-white">
          {/* Row A: Type Filter Tabs */}
          <div className="flex items-stretch justify-between border-b border-[#111111] overflow-x-auto">
            <div
              aria-label="Filter by decor type"
              className="flex items-stretch divide-x divide-[#111111]"
              role="tablist"
            >
              <button
                aria-selected={selectedGroup === "ALL"}
                className={`px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                  selectedGroup === "ALL"
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                }`}
                role="tab"
                type="button"
                onClick={() => {
                  setSelectedGroup("ALL");
                  setSelectedCategoryId("ALL");
                }}
              >
                ALL TYPES ({packages.length})
              </button>
              {availableGroups.map((group) => {
                const active = selectedGroup === group;
                const count = packagesCountByGroup.get(group) ?? 0;
                return (
                  <button
                    key={group}
                    aria-selected={active}
                    className={`px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-[#111111] text-white"
                        : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                    }`}
                    role="tab"
                    type="button"
                    onClick={() => {
                      setSelectedGroup(group);
                      setSelectedCategoryId("ALL");
                    }}
                  >
                    {group.toUpperCase()} ({count})
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center px-5 font-mono text-xs uppercase tracking-wider text-zinc-500 whitespace-nowrap shrink-0 tabular-nums border-l border-[#111111]">
              SHOWING {filteredPackages.length} OF {packages.length} PACKAGES
            </div>
          </div>

          {/* Row B: Search, Category Select, Quick Chips & Sort */}
          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[#111111] bg-[#F9F9F8]">
            <div className="md:col-span-4 relative flex items-center bg-white">
              <Search className="pointer-events-none absolute left-4 h-4 w-4 text-zinc-500" />
              <input
                aria-label="Search packages by title, SKU, or inclusion"
                className="h-11 w-full bg-transparent pl-11 pr-4 font-mono text-xs uppercase tracking-wider text-[#111111] placeholder:text-zinc-400 focus:outline-none"
                placeholder="SEARCH TITLE, SKU, OR INCLUSION..."
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="md:col-span-3 bg-white">
              <select
                aria-label="Filter by category"
                className="h-11 w-full bg-transparent px-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] cursor-pointer focus:outline-none"
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
              >
                <option value="ALL">ALL CATEGORIES ({visibleCategoriesForSelect.length})</option>
                {visibleCategoriesForSelect.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 flex items-stretch divide-x divide-[#111111]">
              <button
                aria-pressed={expressOnly}
                className={`flex-1 h-11 px-3 font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  expressOnly
                    ? "bg-[#FF4D00] text-white"
                    : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                }`}
                type="button"
                onClick={() => setExpressOnly((v) => !v)}
              >
                <Zap className="h-3.5 w-3.5" />
                <span>90-MIN</span>
              </button>
              <button
                aria-pressed={under3000Only}
                className={`flex-1 h-11 px-3 font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center cursor-pointer transition-colors ${
                  under3000Only
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                }`}
                type="button"
                onClick={() => setUnder3000Only((v) => !v)}
              >
                &lt; ₹3,000
              </button>
              <button
                aria-pressed={featuredOnly}
                className={`flex-1 h-11 px-3 font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  featuredOnly
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                }`}
                type="button"
                onClick={() => setFeaturedOnly((v) => !v)}
              >
                <Sparkles className="h-3 w-3" />
                <span>TOP</span>
              </button>
            </div>

            <div className="md:col-span-2 flex items-center bg-white px-3 gap-2">
              <ArrowDownUp className="h-3.5 w-3.5 text-zinc-500 shrink-0" />
              <select
                aria-label="Sort packages"
                className="h-11 w-full bg-transparent font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] cursor-pointer focus:outline-none"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              >
                <option value="default">SORT: FEATURED</option>
                <option value="price-asc">PRICE: LOW → HIGH</option>
                <option value="price-desc">PRICE: HIGH → LOW</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4. SYSTEMATIC CATEGORY-BY-CATEGORY PACKAGE SECTIONS */}
        {groupedSections.length === 0 ? (
          <div className="border-b border-[#111111] bg-white px-6 py-16 text-center space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [0 PACKAGES MATCH CURRENT FILTER]
            </p>
            <h2 className="text-2xl font-black uppercase tracking-tight">
              NO PACKAGES MATCH YOUR FILTER COMBINATION
            </h2>
            <p className="font-mono text-xs uppercase text-zinc-600">
              CLEAR ACTIVE FILTERS TO BROWSE ALL TYPES AND CATEGORIES.
            </p>
            <div className="pt-2">
              <button
                className="rounded-none bg-[#FF4D00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer"
                type="button"
                onClick={resetFilters}
              >
                RESET ALL FILTERS →
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#111111]">
            {groupedSections.map(({ category, items }, sectionIdx) => (
              <section
                key={category.id}
                aria-labelledby={`heading-${category.id}`}
                className="scroll-mt-36"
                id={`cat-${category.slug}`}
              >
                {/* Category Header Band */}
                <div className="border-b border-[#111111] bg-white px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider">
                      <span className="bg-[#111111] text-white px-2 py-0.5 tabular-nums">
                        {String(sectionIdx + 1).padStart(2, "0")}
                      </span>
                      <span className="border border-[#111111] bg-[#F9F9F8] px-2 py-0.5 text-[#FF4D00]">
                        TYPE: {category.group.toUpperCase()}
                      </span>
                      <span className="text-zinc-500">
                        FROM {formatINR(category.startingPrice)}
                      </span>
                    </div>
                    <h2
                      className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111111]"
                      id={`heading-${category.id}`}
                    >
                      {category.name}
                    </h2>
                    <p className="text-sm text-zinc-600 max-w-2xl">
                      {category.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs uppercase">
                    <span className="border border-[#111111] bg-[#F9F9F8] px-3 py-2 font-bold tabular-nums">
                      {items.length} {items.length === 1 ? "PACKAGE" : "PACKAGES"}
                    </span>
                    <button
                      className="bg-[#FF4D00] text-white px-4 py-2 font-bold hover:bg-[#111111] transition-colors cursor-pointer"
                      type="button"
                      onClick={() => openConfigureModal(items[0] ?? null)}
                    >
                      BOOK CATEGORY →
                    </button>
                  </div>
                </div>

                {/* Packages Grid or Custom Bespoke Fallback */}
                {items.length === 0 ? (
                  <div className="bg-[#F9F9F8] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                        BESPOKE STYLING AVAILABLE
                      </p>
                      <p className="text-sm text-zinc-700">
                        Custom tailored setups for{" "}
                        <span className="font-semibold text-[#111111]">
                          {category.name}
                        </span>{" "}
                        starting at {formatINR(category.startingPrice)}.
                      </p>
                    </div>
                    <button
                      className="rounded-none border border-[#111111] bg-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer shrink-0"
                      type="button"
                      onClick={() => openConfigureModal(null)}
                    >
                      REQUEST CUSTOM QUOTE →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-[#111111] gap-[1px]">
                    {items.map((pkg) => (
                      <article
                        key={`${category.id}-${pkg.id}`}
                        className="bg-white flex flex-col justify-between group"
                      >
                        <div>
                          {/* Card Top Spec Row */}
                          <div className="border-b border-[#111111] px-4 py-2.5 flex items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase tracking-wider tabular-nums">
                            <span>SKU: {pkg.sku}</span>
                            <span className="text-zinc-600">
                              {pkg.duration} ·{" "}
                              {pkg.sameDayEligible ? (
                                <span className="text-[#FF4D00]">90-MIN</span>
                              ) : (
                                "SCHEDULED"
                              )}
                            </span>
                          </div>

                          {/* 4:3 Visual Frame */}
                          <Link
                            aria-label={`Inspect ${pkg.title}`}
                            className="block aspect-[4/3] border-b border-[#111111] overflow-hidden relative bg-[#111111]"
                            href={`/package/${pkg.slug}`}
                          >
                            <Image
                              alt={pkg.imageAlt}
                              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                              fill
                              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                              src={pkg.image}
                              unoptimized={typeof pkg.image === "string"}
                            />
                            <span className="absolute bottom-0 left-0 bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5">
                              {pkg.photoTag}
                            </span>
                          </Link>

                          {/* Title, Description & Highlights */}
                          <div className="p-5 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <Link
                                className="text-lg font-black uppercase tracking-tight leading-tight text-[#111111] hover:text-[#FF4D00] transition-colors"
                                href={`/package/${pkg.slug}`}
                              >
                                <h3>{pkg.title}</h3>
                              </Link>
                              <Link
                                aria-label={`View full specification for ${pkg.title}`}
                                className="shrink-0 p-1 text-zinc-500 hover:text-[#FF4D00]"
                                href={`/package/${pkg.slug}`}
                              >
                                <ArrowUpRight className="h-4 w-4" />
                              </Link>
                            </div>

                            <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                              {pkg.description}
                            </p>

                            <ul className="space-y-1 font-mono text-[11px] text-zinc-700">
                              {pkg.highlights.slice(0, 3).map((hl) => (
                                <li key={hl} className="truncate">
                                  • {hl}
                                </li>
                              ))}
                              <li className="text-zinc-500 truncate">
                                • Space: {pkg.spaceRequired}
                              </li>
                            </ul>
                          </div>
                        </div>

                        {/* Bottom Action Row */}
                        <div className="border-t border-[#111111] grid grid-cols-12 divide-x divide-[#111111]">
                          <div className="col-span-5 px-4 py-3 flex items-baseline gap-1.5 bg-white tabular-nums">
                            <span className="font-mono text-base font-black text-[#111111]">
                              {formatINR(pkg.price)}
                            </span>
                            {pkg.mrp > pkg.price && (
                              <del className="font-mono text-[11px] text-zinc-400">
                                {formatINR(pkg.mrp)}
                              </del>
                            )}
                          </div>
                          <Link
                            className="col-span-3 flex items-center justify-center bg-[#F9F9F8] font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                            href={`/package/${pkg.slug}`}
                          >
                            SPEC
                          </Link>
                          <button
                            className="col-span-4 flex items-center justify-center bg-[#FF4D00] font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer"
                            type="button"
                            onClick={() => openConfigureModal(pkg)}
                          >
                            BOOK +
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </section>

      {/* Modals */}
      <SwissBookingModal
        key={`catalog-booking-${bookingModal.key}`}
        initialPincode=""
        initialSetup={bookingModal.setup}
        isOpen={bookingModal.open}
        onBookingConfirmed={(newOrder) => {
          setOrders((prev) => ({ ...prev, [newOrder.id]: newOrder }));
        }}
        onClose={() => setBookingModal((prev) => ({ ...prev, open: false }))}
        onOpenTrack={(id) => {
          setBookingModal((prev) => ({ ...prev, open: false }))
          openTrackModal(id);
        }}
      />

      <SwissTrackModal
        key={`catalog-track-${trackModal.key}`}
        initialOrderId={trackModal.orderId}
        isOpen={trackModal.open}
        orders={orders}
        onClose={() => setTrackModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
