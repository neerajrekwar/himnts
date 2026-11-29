"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  LogOut,
  Menu,
  User,
  X,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";

import {
  HERO_IMAGE,
  INITIAL_TRACKED_ORDERS,
  SWISS_CATALOG,
  formatINR,
  type SwissBudgetTier,
  type SwissFilterTab,
  type SwissOccasionKey,
  type SwissSetupSpec,
  type TrackedOrder,
} from "@/data/himnts-catalog";
import {
  SwissBookingModal,
  SwissTrackModal,
} from "@/components/himnts/SwissModals";

const HEADER_LINKS: {
  code: string;
  label: string;
  occasion: SwissOccasionKey;
}[] = [
  { code: "01.", label: "BIRTHDAYS", occasion: "BIRTHDAY" },
  { code: "02.", label: "ANNIVERSARIES", occasion: "ANNIVERSARY" },
  { code: "03.", label: "BABY WELCOME", occasion: "WELCOME BABY" },
  { code: "04.", label: "CUSTOM", occasion: "CUSTOM" },
];

const BUDGET_TIERS: { value: Exclude<SwissBudgetTier, "ALL">; label: string }[] = [
  { value: "UNDER_2000", label: "< ₹2,000" },
  { value: "2000_4999", label: "₹2,000–₹4,999" },
  { value: "5000_PLUS", label: "₹5,000+" },
];

const FILTER_TABS: { id: SwissFilterTab; label: string }[] = [
  { id: "ALL", label: "ALL SETUPS (24)" },
  { id: "UNDER_2000", label: "UNDER ₹2,000" },
  { id: "EXPRESS_90", label: "90-MIN EXPRESS" },
  { id: "CANDLELIGHT", label: "CANDLELIGHT" },
  { id: "CUSTOM_NEON", label: "CUSTOM NEON" },
];

const PROTOCOL_STEPS = [
  {
    code: "01 / LOCK SLOT",
    title: "RESERVE 2-HOUR WINDOW",
    description:
      "Select design, enter pincode, and reserve a 2-hour arrival window with ₹499 advance.",
  },
  {
    code: "02 / DISPATCH & SETUP",
    title: "ON-SITE EXECUTION",
    description:
      "Verified Himnts decorator arrives with fresh balloons, stands, and residue-free adhesives.",
  },
  {
    code: "03 / HANDOVER",
    title: "INSPECT & SETTLE",
    description:
      "Complete room transformation inspected before final balance payment via UPI/Card.",
  },
] as const;

const NCR_PINCODES = [
  { zone: "DWARKA HUB", codes: "110075 · 110077 · 110078" },
  { zone: "SOUTH DELHI", codes: "110016 · 110019 · 110048" },
  { zone: "GURUGRAM DLF", codes: "122001 · 122002 · 122009" },
  { zone: "NOIDA EXPRESS", codes: "201301 · 201304 · 201309" },
  { zone: "WEST DELHI", codes: "110015 · 110027 · 110058" },
] as const;

function matchesBudgetTier(price: number, tier: SwissBudgetTier): boolean {
  if (tier === "ALL") return true;
  if (tier === "UNDER_2000") return price < 2000;
  if (tier === "2000_4999") return price >= 2000 && price <= 4999;
  return price >= 5000;
}

export function HomeExperience() {
  const { authLoading, isAuthenticated, user, logout } = useRoleAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const accountHref = getUserPortalPath(user);
  const shortFirstName = user?.name?.trim().split(/\s+/)[0] || "ACCOUNT";

  // Active Catalog Filters
  const [activeTab, setActiveTab] = useState<SwissFilterTab>("ALL");
  const [activeOccasionFilter, setActiveOccasionFilter] = useState<
    SwissOccasionKey | "ALL"
  >("ALL");
  const [activeBudgetFilter, setActiveBudgetFilter] =
    useState<SwissBudgetTier>("ALL");

  // Modals & Live Order State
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

  const scrollToCatalog = () => {
    const el = document.getElementById("catalog-matrix");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleHeaderOccasion = (occasion: SwissOccasionKey) => {
    setMobileNavOpen(false);
    setActiveTab("ALL");
    setActiveBudgetFilter("ALL");
    setActiveOccasionFilter(occasion);
    scrollToCatalog();
  };

  const handleTabSelect = (tab: SwissFilterTab) => {
    setActiveTab(tab);
    setActiveOccasionFilter("ALL");
    setActiveBudgetFilter("ALL");
  };

  const handleResetFilters = () => {
    setActiveTab("ALL");
    setActiveOccasionFilter("ALL");
    setActiveBudgetFilter("ALL");
  };

  const openConfigureModal = (setup: SwissSetupSpec | null) => {
    setBookingModal((prev) => ({
      open: true,
      setup,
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

  const filteredSetups = useMemo(() => {
    return SWISS_CATALOG.filter((item) => {
      if (activeTab === "UNDER_2000" && item.price >= 2000) return false;
      if (activeTab === "EXPRESS_90" && !item.isExpress90) return false;
      if (activeTab === "CANDLELIGHT" && !item.isCandlelight) return false;
      if (activeTab === "CUSTOM_NEON" && !item.isCustomNeon) return false;

      if (
        activeOccasionFilter !== "ALL" &&
        item.occasion !== activeOccasionFilter
      ) {
        return false;
      }

      if (!matchesBudgetTier(item.price, activeBudgetFilter)) {
        return false;
      }

      return true;
    });
  }, [activeTab, activeOccasionFilter, activeBudgetFilter]);

  const hasSecondaryQuery =
    activeOccasionFilter !== "ALL" || activeBudgetFilter !== "ALL";

  const whatsappDirectUrl = `https://wa.me/919810000000?text=${encodeURIComponent(
    "Hi Himnts Dispatch! Looking for a same-day event decoration setup in Delhi NCR."
  )}`;

  const heroFeaturedSetup =
    SWISS_CATALOG.find((item) => item.id === "swiss-108") ?? SWISS_CATALOG[0];

  return (
    <div
      className="min-h-screen bg-[#F9F9F8] text-[#111111] selection:bg-[#FF4D00] selection:text-white pb-14 md:pb-0"
      id="top"
    >
      {/* 2. STRUCTURAL GRID HEADER */}
      <header className="sticky top-0 z-40 w-full border-b border-[#111111] bg-[#F9F9F8]">
        <div className="flex h-14 w-full items-stretch justify-between divide-x divide-[#111111]">
          {/* Cell 1: Brand Emblem + Wordmark */}
          <a
            className="flex items-center gap-3 px-4 sm:px-6 py-4 whitespace-nowrap shrink-0 hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
            href="#top"
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center border border-[#111111] bg-white rounded-none"
            >
              <span className="h-2.5 w-2.5 bg-[#FF4D00] rounded-none" />
            </span>
            <span className="font-mono text-sm font-bold tracking-wider uppercase text-[#111111]">
              HIMNTS // DECOR
            </span>
          </a>

          {/* Cell 2: Navigation Links */}
          <nav
            aria-label="Primary categories"
            className="hidden xl:flex flex-1 items-stretch divide-x divide-[#D4D4D8]"
          >
            {HEADER_LINKS.map((item) => {
              const isSelected = activeOccasionFilter === item.occasion;
              return (
                <button
                  key={item.code}
                  className={`flex items-center gap-1.5 px-5 py-4 font-mono text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00] ${
                    isSelected
                      ? "bg-[#111111] text-white"
                      : "text-[#111111] hover:bg-white hover:text-[#FF4D00]"
                  }`}
                  type="button"
                  onClick={() => handleHeaderOccasion(item.occasion)}
                >
                  <span className={isSelected ? "text-[#FF4D00]" : "text-zinc-500"}>
                    {item.code}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
            <Link
              className="flex items-center gap-1.5 px-5 py-4 font-mono text-xs font-semibold tracking-wider uppercase whitespace-nowrap shrink-0 text-[#111111] hover:bg-white hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
              href="/catalog"
            >
              <span className="text-zinc-500">05.</span>
              <span>FULL CATALOG</span>
            </Link>
          </nav>

          {/* Cell 3: Live Hub Status (Clickable to Track Order) */}
          <button
            className="hidden md:flex items-center gap-2.5 px-5 py-4 font-mono text-xs font-semibold uppercase tracking-wider text-[#111111] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
            title="Track active Delhi NCR dispatch"
            type="button"
            onClick={() => openTrackModal()}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 bg-[#FF4D00] animate-pulse rounded-none shrink-0"
            />
            <span>DELHI NCR • EXPRESS SLOTS OPEN</span>
          </button>

          {/* Cell 4: User Auth + Primary Action Block + Mobile Drawer Toggle */}
          <div className="flex items-stretch shrink-0 divide-x divide-[#111111]">
            {!authLoading && isAuthenticated && user ? (
              <Link
                className="inline-flex items-center gap-2 bg-white px-4 sm:px-5 py-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                href={accountHref}
              >
                <User className="h-3.5 w-3.5 text-[#FF4D00] shrink-0" />
                <span className="max-w-[96px] truncate">{shortFirstName}</span>
              </Link>
            ) : (
              <Link
                className="inline-flex items-center gap-2 bg-white px-4 sm:px-5 py-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                href="/login"
              >
                <User className="h-3.5 w-3.5 text-[#FF4D00] shrink-0" />
                <span>LOGIN</span>
              </Link>
            )}

            <button
              className="hidden sm:inline-flex items-center justify-center rounded-none bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
              type="button"
              onClick={() => openConfigureModal(null)}
            >
              BOOK SETUP →
            </button>

            <button
              aria-expanded={mobileNavOpen}
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              className="inline-flex xl:hidden items-center justify-center px-4 py-4 bg-[#F9F9F8] text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
              type="button"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              {mobileNavOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Zero-Radius Navigation Drawer */}
        {mobileNavOpen && (
          <div className="xl:hidden border-t border-[#111111] bg-white divide-y divide-[#111111]">
            <div className="grid grid-cols-2 divide-x divide-[#111111]">
              {HEADER_LINKS.map((item, idx) => (
                <button
                  key={item.code}
                  className={`px-4 py-3.5 text-left font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer ${
                    idx < 2 ? "border-b border-[#111111]" : ""
                  }`}
                  type="button"
                  onClick={() => handleHeaderOccasion(item.occasion)}
                >
                  <span className="text-[#FF4D00] mr-1.5">{item.code}</span>
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between px-4 py-3 bg-white font-mono text-xs uppercase">
              {!authLoading && isAuthenticated && user ? (
                <>
                  <Link
                    className="inline-flex items-center gap-2 font-bold text-[#111111] hover:text-[#FF4D00]"
                    href={accountHref}
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <User className="h-3.5 w-3.5 text-[#FF4D00]" />
                    <span>MY ACCOUNT ({shortFirstName})</span>
                  </Link>
                  <button
                    className="inline-flex items-center gap-1.5 font-bold text-[#FF4D00] hover:underline cursor-pointer"
                    type="button"
                    onClick={async () => {
                      setMobileNavOpen(false);
                      await logout();
                    }}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>SIGN OUT</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    className="inline-flex items-center gap-2 font-bold text-[#111111] hover:text-[#FF4D00]"
                    href="/login"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    <User className="h-3.5 w-3.5 text-[#FF4D00]" />
                    <span>CUSTOMER LOGIN / REGISTER</span>
                  </Link>
                  <Link
                    className="font-bold text-zinc-500 hover:text-[#FF4D00]"
                    href="/offers"
                    onClick={() => setMobileNavOpen(false)}
                  >
                    OFFERS →
                  </Link>
                </>
              )}
            </div>
            <div className="flex items-center justify-between px-4 py-3 bg-[#F9F9F8]">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider">
                <span className="h-2 w-2 bg-[#FF4D00] animate-pulse rounded-none" />
                DELHI NCR • EXPRESS SLOTS OPEN
              </span>
              <button
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF4D00] underline cursor-pointer"
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  openTrackModal();
                }}
              >
                TRACK ORDER
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 3. HERO SECTION — EDITORIAL SPLIT (LEFT: COPY + SPEC STRIP, RIGHT: IMAGE) */}
        <section
          aria-label="Same-day event decoration overview"
          className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]"
        >
          {/* Left 6 Columns: Headline, Actions & Architectural Spec Strip */}
          <div className="lg:col-span-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#111111] bg-[#F9F9F8]">
            <div className="p-6 sm:p-10 lg:p-12 space-y-6 my-auto">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                [SYS.01 // SAME-DAY EVENT STYLING]
              </p>

              <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] font-black tracking-tighter leading-[0.95] uppercase text-[#111111] text-balance max-w-2xl">
                PRECISION EVENT DECORATION. DELIVERED IN 90 MIN.
              </h1>

              <p className="max-w-lg text-base sm:text-lg leading-relaxed text-zinc-700 font-medium">
                Fixed transparent pricing. Wall-safe installation. Zero hidden
                charges across Delhi NCR.
              </p>

              <div className="flex flex-wrap items-stretch gap-3 pt-2">
                <button
                  className="rounded-none bg-[#FF4D00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  type="button"
                  onClick={() => openConfigureModal(null)}
                >
                  BOOK EXPRESS SETUP →
                </button>
                <button
                  className="rounded-none border border-[#111111] bg-white px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  type="button"
                  onClick={scrollToCatalog}
                >
                  EXPLORE CATALOG
                </button>
              </div>
            </div>

            {/* Bottom Architectural Spec Strip inside Left Hero Column */}
            <div className="grid grid-cols-3 border-t border-[#111111] divide-x divide-[#111111] bg-white font-mono">
              <div className="px-4 sm:px-6 py-4">
                <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500">
                  VERIFIED RATING
                </p>
                <p className="mt-1 text-sm sm:text-base font-bold text-[#111111] tabular-nums">
                  4.9 / 5.0 (1,240+)
                </p>
              </div>
              <div className="px-4 sm:px-6 py-4">
                <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500">
                  EXPRESS SLA
                </p>
                <p className="mt-1 text-sm sm:text-base font-bold text-[#111111] tabular-nums">
                  90-MIN DISPATCH
                </p>
              </div>
              <div className="px-4 sm:px-6 py-4">
                <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-zinc-500">
                  SURFACE SPEC
                </p>
                <p className="mt-1 text-sm sm:text-base font-bold text-[#111111]">
                  3M WALL-SAFE
                </p>
              </div>
            </div>
          </div>

          {/* Right 6 Columns: Full-Bleed Architectural Hero Image Showcase */}
          <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[380px] lg:min-h-[480px] bg-[#111111] overflow-hidden group">
            <Image
              alt={HERO_IMAGE.alt}
              className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              src={HERO_IMAGE.src}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/85 via-[#111111]/15 to-transparent"
            />

            {/* Top-left Swiss Installation Badge */}
            <div className="absolute top-0 left-0 border-r border-b border-[#111111] bg-[#111111]/95 px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              <span className="text-[#FF4D00] mr-1.5">●</span>
              FEATURED // {heroFeaturedSetup.sku} · {heroFeaturedSetup.title}
            </div>

            {/* Bottom Architectural Caption Strip */}
            <div className="absolute inset-x-0 bottom-0 border-t border-white/20 bg-[#111111]/90 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-white">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-200 tabular-nums">
                {formatINR(heroFeaturedSetup.price)} ALL-INCLUSIVE ·{" "}
                {heroFeaturedSetup.setupTime} EXPRESS SETUP
              </span>
              <Link
                className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF4D00] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href={`/package/${heroFeaturedSetup.packageSlug}`}
              >
                <span>INSPECT SPEC</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* 4. SPEC-SHEET CATALOG GRID (3-COLUMN BORDERED MATRIX) */}
        <section aria-label="Decoration catalog matrix" id="catalog-matrix">
          {/* Sticky Category Filter Bar */}
          <div className="sticky top-14 z-30 border-b border-[#111111] bg-white flex items-stretch justify-between overflow-x-auto">
            <div
              aria-label="Filter catalog setups"
              className="flex items-stretch divide-x divide-[#111111]"
              role="tablist"
            >
              {FILTER_TABS.map((tab) => {
                const isActive =
                  activeTab === tab.id && activeOccasionFilter === "ALL";
                return (
                  <button
                    key={tab.id}
                    aria-selected={isActive}
                    className={`px-5 sm:px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00] ${
                      isActive
                        ? "bg-[#111111] text-white"
                        : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                    }`}
                    role="tab"
                    type="button"
                    onClick={() => handleTabSelect(tab.id)}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center gap-4 border-l border-[#111111] px-5 font-mono text-xs uppercase tracking-wider text-zinc-600 whitespace-nowrap shrink-0 tabular-nums">
              <span>SHOWING {filteredSetups.length} SPECS</span>
              {hasSecondaryQuery && (
                <button
                  className="font-bold text-[#FF4D00] hover:underline cursor-pointer"
                  type="button"
                  onClick={handleResetFilters}
                >
                  RESET [×]
                </button>
              )}
            </div>
          </div>

          {/* Active Hero Query Telemetry Strip */}
          {hasSecondaryQuery && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111111] bg-[#111111] px-6 py-3 font-mono text-xs uppercase tracking-wider text-white">
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="text-[#FF4D00] font-bold">ACTIVE QUERY:</span>
                {activeOccasionFilter !== "ALL" && (
                  <span>OCCASION: {activeOccasionFilter}</span>
                )}
                {activeBudgetFilter !== "ALL" && (
                  <span>
                    BUDGET:{" "}
                    {
                      BUDGET_TIERS.find((b) => b.value === activeBudgetFilter)
                        ?.label
                    }
                  </span>
                )}
                <span className="text-zinc-400">
                  [{filteredSetups.length} MATCHED]
                </span>
              </div>
              <button
                className="font-bold text-[#FF4D00] hover:underline cursor-pointer"
                type="button"
                onClick={handleResetFilters}
              >
                CLEAR FILTER MATRIX [×]
              </button>
            </div>
          )}

          {/* 3-Column Bordered Product Matrix */}
          {filteredSetups.length === 0 ? (
            <div className="border-b border-[#111111] bg-white px-6 py-16 text-center space-y-4">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                [0 RESULTS IN CURRENT MATRIX FILTER]
              </p>
              <h2 className="text-2xl font-bold uppercase tracking-tight text-[#111111]">
                NO SETUPS MATCH THAT EXACT COMBINATION
              </h2>
              <p className="font-mono text-xs uppercase text-zinc-600">
                RESET FILTERS TO INSPECT ALL DELHI NCR EXPRESS PACKAGES.
              </p>
              <div className="pt-2">
                <button
                  className="rounded-none bg-[#FF4D00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer"
                  type="button"
                  onClick={handleResetFilters}
                >
                  RESET ALL FILTERS →
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#111111] bg-[#111111] gap-[1px]">
              {filteredSetups.map((setup) => (
                <article
                  key={setup.id}
                  className="bg-white flex flex-col justify-between group rounded-none shadow-none"
                >
                  <div>
                    {/* Top Spec Header */}
                    <div className="border-b border-[#111111] px-4 py-2.5 flex items-center justify-between gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#111111] tabular-nums">
                      <span>SKU: {setup.sku}</span>
                      <span className="text-zinc-600">
                        SETUP TIME: {setup.setupTime}
                      </span>
                    </div>

                    {/* 4:3 Image Frame */}
                    <Link
                      aria-label={`Inspect full specification for ${setup.title}`}
                      className="block aspect-[4/3] border-b border-[#111111] overflow-hidden relative bg-[#111111] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                      href={`/package/${setup.packageSlug}`}
                    >
                      <Image
                        alt={setup.imageAlt}
                        className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                        fill
                        referrerPolicy="no-referrer"
                        src={setup.image}
                      />
                      <span className="absolute bottom-0 left-0 bg-[#111111] text-white font-mono text-xs font-semibold uppercase tracking-wider px-2.5 py-1.5 rounded-none">
                        {setup.photoTag}
                      </span>
                    </Link>

                    {/* Title & Technical Inclusions */}
                    <div className="p-5 space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          className="text-xl font-bold uppercase tracking-tight leading-tight text-[#111111] hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                          href={`/package/${setup.packageSlug}`}
                        >
                          <h2>{setup.title}</h2>
                        </Link>
                        <Link
                          aria-label={`Open full customizer for ${setup.title}`}
                          className="shrink-0 p-1 text-zinc-500 hover:text-[#FF4D00] transition-colors"
                          href={`/package/${setup.packageSlug}`}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </div>

                      <ul className="text-xs font-mono text-zinc-600 grid grid-cols-2 gap-x-2 gap-y-1.5">
                        {setup.specs.map((spec) => (
                          <li key={spec} className="truncate">
                            • {spec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Bottom Price & Action Footer */}
                  <div className="border-t border-[#111111] grid grid-cols-2 divide-x divide-[#111111]">
                    <div className="px-4 py-3.5 flex items-baseline gap-2 bg-white tabular-nums">
                      <span className="font-mono text-lg font-bold text-[#111111]">
                        {formatINR(setup.price)}
                      </span>
                      <del className="font-mono text-xs text-zinc-400">
                        {formatINR(setup.mrp)}
                      </del>
                    </div>
                    <button
                      className="rounded-none bg-[#F9F9F8] px-4 py-3.5 text-[#111111] group-hover:bg-[#FF4D00] group-hover:text-white hover:bg-[#FF4D00] hover:text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
                      type="button"
                      onClick={() => openConfigureModal(setup)}
                    >
                      CONFIGURE +
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Full Types & Categories Catalog Bar */}
          <div className="border-b border-[#111111] bg-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-mono text-xs uppercase tracking-wider text-zinc-600">
              EXPLORE ALL TYPES (PERSONAL, WEDDING, CORPORATE, CUSTOM) &amp; CATEGORY PACKAGES
            </span>
            <Link
              className="inline-flex items-center justify-center gap-2 bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF4D00] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/catalog"
            >
              <span>OPEN FULL /CATALOG</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* 5. OPERATIONAL PROTOCOL STRIP (3-STEP EXECUTION) */}
        <section
          aria-label="Operational execution protocol"
          className="border-b border-[#111111] bg-[#F9F9F8]"
        >
          <div className="border-b border-[#111111] px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>[SYS.02 // EXECUTION PROTOCOL]</span>
            <span className="text-zinc-600">3-STAGE STANDARD OPERATING PROCEDURE</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#111111]">
            {PROTOCOL_STEPS.map((step) => (
              <div
                key={step.code}
                className="p-6 sm:p-8 flex flex-col justify-between gap-4 bg-[#F9F9F8]"
              >
                <div className="space-y-3">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                    {step.code}
                  </p>
                  <h2 className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                    {step.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-zinc-700">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* 6. ARCHITECTURAL 4-COLUMN BORDERED FOOTER */}
      <footer className="bg-[#111111] text-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-800 border-b border-zinc-800">
          {/* Col 1: Brand Manifesto */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-5 w-5 items-center justify-center border border-white bg-[#111111]"
                >
                  <span className="h-2 w-2 bg-[#FF4D00]" />
                </span>
                <span className="font-mono text-sm font-bold uppercase tracking-wider">
                  HIMNTS // DECOR
                </span>
              </div>
              <p className="text-sm leading-relaxed text-zinc-300">
                Architectural event styling and balloon installations engineered
                for punctuality, zero wall damage, and fixed upfront pricing
                across Delhi NCR.
              </p>
            </div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              STUDIO: PLOT 14, SECTOR 12 DWARKA, NEW DELHI 110075
            </div>
          </div>

          {/* Col 2: Service Pincodes */}
          <div className="p-6 sm:p-8 space-y-4">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              SERVICE PINCODES // NCR
            </h2>
            <ul className="space-y-2.5 font-mono text-xs tabular-nums">
              {NCR_PINCODES.map((hub) => (
                <li
                  key={hub.zone}
                  className="flex flex-col border-b border-zinc-800 pb-2 last:border-b-0 last:pb-0"
                >
                  <span className="font-bold text-white">{hub.zone}</span>
                  <span className="text-zinc-400">{hub.codes}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Policies */}
          <div className="p-6 sm:p-8 space-y-4">
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              POLICIES &amp; GUARANTEES
            </h2>
            <ul className="space-y-3 font-mono text-xs uppercase tracking-wider">
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/policies#cancellation"
                >
                  <span>CANCELLATION</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/policies#wall-safety"
                >
                  <span>WALL-SAFE GUARANTEE</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/policies#prop-rentals"
                >
                  <span>RENTED PROP PICKUP</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-200 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/policies#service-areas"
                >
                  <span>FULL COVERAGE MAP</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-300 hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/login"
                >
                  <span>USER LOGIN</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-400 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/wks/login"
                >
                  <span>WORKER DISPATCH</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
              <li>
                <Link
                  className="inline-flex items-center justify-between w-full text-zinc-400 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href="/admin/login"
                >
                  <span>ADMIN CONSOLE</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Direct WhatsApp Dispatch */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                DIRECT DISPATCH DESK
              </h2>
              <p className="font-mono text-sm font-bold text-white tabular-nums">
                +91 98100 00000
              </p>
              <p className="font-mono text-xs text-zinc-400 uppercase">
                OPERATIONAL DAILY · 08:00 – 23:00 IST
              </p>
            </div>

            <div className="space-y-2.5">
              <a
                className="flex w-full items-center justify-between rounded-none bg-[#FF4D00] px-4 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#111111] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href={whatsappDirectUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <span>WHATSAPP DISPATCH</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <button
                className="flex w-full items-center justify-between rounded-none border border-zinc-700 bg-transparent px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-white hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                type="button"
                onClick={() => openTrackModal()}
              >
                <span>TRACK ORDER ID</span>
                <span>[↗]</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
          <span>
            © {new Date().getFullYear()} HIMNTS CELEBRATIONS PVT. LTD.
          </span>
          <span>UPI · CARDS · ₹499 ADVANCE LOCK · ZERO HIDDEN FEES</span>
        </div>
      </footer>

      {/* MOBILE-ONLY STICKY BOTTOM ACTION BAR */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-2 border-t-2 border-[#111111]">
        <a
          className="flex items-center justify-center rounded-none bg-white py-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] border-r border-[#111111] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
          href={whatsappDirectUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          WHATSAPP QUOTE
        </a>
        <button
          className="flex items-center justify-center rounded-none bg-[#FF4D00] py-4 font-mono text-xs font-bold uppercase tracking-wider text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={() => openConfigureModal(null)}
        >
          BOOK NOW
        </button>
      </div>

      {/* ZERO-RADIUS SWISS MODALS */}
      <SwissBookingModal
        key={`booking-${bookingModal.key}`}
        initialPincode=""
        initialSetup={bookingModal.setup}
        isOpen={bookingModal.open}
        onBookingConfirmed={(newOrder) => {
          setOrders((prev) => ({ ...prev, [newOrder.id]: newOrder }));
        }}
        onClose={() => setBookingModal((prev) => ({ ...prev, open: false }))}
        onOpenTrack={(id) => {
          setBookingModal((prev) => ({ ...prev, open: false }));
          openTrackModal(id);
        }}
      />

      <SwissTrackModal
        key={`track-${trackModal.key}`}
        initialOrderId={trackModal.orderId}
        isOpen={trackModal.open}
        orders={orders}
        onClose={() => setTrackModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
