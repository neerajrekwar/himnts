"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { MotionConfig, motion } from "motion/react";
import { Button } from "@heroui/react";
import {
  ArrowRight,
  Check,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
} from "lucide-react";

import {
  BENTO_OCCASIONS,
  BUDGET_OPTIONS,
  HERO_IMAGE,
  HERO_OCCASIONS,
  HOW_IT_WORKS_STEPS,
  INITIAL_TRACKED_ORDERS,
  TESTIMONIALS,
  TRENDING_PACKAGES,
  formatINR,
  type BudgetRange,
  type DecorPackage,
  type OccasionFilter,
  type TrackedOrder,
} from "@/data/himnts-catalog";
import { Header } from "@/components/himnts/Header";
import { BookingModal } from "@/components/himnts/BookingModal";
import { TrackOrderModal } from "@/components/himnts/TrackOrderModal";

const CATEGORY_TABS: OccasionFilter[] = [
  "All",
  "Birthday",
  "Anniversary",
  "Welcome Baby",
  "Proposal",
  "Festive",
  "Custom",
];

function matchesBudget(price: number, budget: BudgetRange): boolean {
  if (budget === "all") return true;
  if (budget === "under-2000") return price < 2000;
  if (budget === "2000-5000") return price >= 2000 && price <= 5000;
  return price > 5000;
}

export function HomeExperience() {
  const [selectedCity, setSelectedCity] = useState("Delhi NCR");

  // Hero Quick-Finder controls
  const [finderOccasion, setFinderOccasion] = useState<string>("Birthday");
  const [finderBudget, setFinderBudget] = useState<BudgetRange>("all");
  const [finderPincode, setFinderPincode] = useState("");
  const [serviceNote, setServiceNote] = useState<string | null>(null);

  // Active package grid filters
  const [activeCategory, setActiveCategory] = useState<OccasionFilter>("All");
  const [activeBudget, setActiveBudget] = useState<BudgetRange>("all");

  // Wishlist state
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Modals & Orders
  const [orders, setOrders] = useState<Record<string, TrackedOrder>>(
    INITIAL_TRACKED_ORDERS
  );
  const [bookingModalState, setBookingModalState] = useState<{
    open: boolean;
    pkg: DecorPackage | null;
    instanceKey: number;
  }>({ open: false, pkg: null, instanceKey: 0 });

  const [trackModalState, setTrackModalState] = useState<{
    open: boolean;
    orderId: string;
    instanceKey: number;
  }>({ open: false, orderId: "HMT-4821", instanceKey: 0 });

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleNavigateOccasion = (occasion: OccasionFilter) => {
    setActiveCategory(occasion);
    setActiveBudget("all");
    scrollToSection("packages");
  };

  const handleQuickFinderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveCategory(finderOccasion as OccasionFilter);
    setActiveBudget(finderBudget);
    const trimmedArea = finderPincode.trim();
    if (trimmedArea) {
      setServiceNote(
        `Express 90-min styling available in ${trimmedArea} (${selectedCity}).`
      );
    } else {
      setServiceNote(null);
    }
    scrollToSection("packages");
  };

  const toggleWishlist = (pkgId: string) => {
    setWishlist((prev) =>
      prev.includes(pkgId)
        ? prev.filter((id) => id !== pkgId)
        : [...prev, pkgId]
    );
  };

  const openBooking = (pkg: DecorPackage | null) => {
    setBookingModalState((prev) => ({
      open: true,
      pkg,
      instanceKey: prev.instanceKey + 1,
    }));
  };

  const openTrackOrder = (orderId = "HMT-4821") => {
    setTrackModalState((prev) => ({
      open: true,
      orderId,
      instanceKey: prev.instanceKey + 1,
    }));
  };

  const filteredPackages = useMemo(() => {
    return TRENDING_PACKAGES.filter((pkg) => {
      const occasionOk =
        activeCategory === "All" || pkg.occasion === activeCategory;
      const budgetOk = matchesBudget(pkg.price, activeBudget);
      return occasionOk && budgetOk;
    });
  }, [activeCategory, activeBudget]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#272838] text-[#F9F8F8]" id="top">
        {/* 2. Sticky Navigation Bar */}
        <Header
          selectedCity={selectedCity}
          onNavigateOccasion={handleNavigateOccasion}
          onOpenBooking={() => openBooking(null)}
          onOpenTrackOrder={() => openTrackOrder()}
          onScrollToGallery={() => scrollToSection("gallery")}
          onSelectCity={setSelectedCity}
        />

        <main>
          {/* 3. Conversion-Focused Hero Section (60% #272838 canvas scrim + 30% #323347 bar + 10% #F3DE8A CTA) */}
          <section className="relative overflow-hidden border-b border-[#7E7F9A]/25">
            {/* Full-bleed atmospheric backdrop */}
            <div className="absolute inset-0 z-0">
              <Image
                alt={HERO_IMAGE.alt}
                className="object-cover object-center"
                fill
                priority
                referrerPolicy="no-referrer"
                src={HERO_IMAGE.src}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#272838] via-[#272838]/88 to-[#323347]/50" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#272838] via-transparent to-[#272838]/60" />
            </div>

            <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl"
                initial={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                {/* Eyebrow (#F3DE8A on #272838 = 14.8:1 AAA contrast) */}
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#F3DE8A] uppercase">
                  <span>SAME-DAY SETUP</span>
                  <span aria-hidden="true" className="text-[#EB9486]">
                    •
                  </span>
                  <span>100% ON-TIME GUARANTEE</span>
                </p>

                {/* H1 Headline */}
                <h1 className="mt-4 font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-semibold leading-[1.08] tracking-tight text-[#F9F8F8] text-balance">
                  Turn Any Room Into an Unforgettable Celebration.
                </h1>

                {/* Subheadline */}
                <p className="mt-5 max-w-2xl text-base sm:text-lg leading-relaxed text-[#DFDFE8]">
                  Curated balloon arches, romantic candlelight setups, and
                  custom theme backdrops delivered and styled at your doorstep
                  in 90 minutes.
                </p>
              </motion.div>

              {/* Interactive Quick-Finder Bar (30% #323347 surface with #7E7F9A border & #272838 inputs) */}
              <motion.form
                animate={{ opacity: 1, y: 0 }}
                className="mt-9 max-w-5xl rounded-2xl border border-[#7E7F9A]/40 bg-[#323347]/90 p-3 sm:p-4 shadow-2xl backdrop-blur-md"
                initial={{ opacity: 0, y: 16 }}
                transition={{
                  duration: 0.45,
                  delay: 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                onSubmit={handleQuickFinderSubmit}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                  {/* 1. Occasion Dropdown */}
                  <label className="lg:col-span-3 block">
                    <span className="block px-1 text-[11px] font-medium text-[#DFDFE8] mb-1.5">
                      Occasion
                    </span>
                    <select
                      aria-label="Select occasion"
                      className="h-11 w-full rounded-xl border border-[#7E7F9A]/40 bg-[#272838] px-3.5 text-sm font-medium text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none cursor-pointer"
                      value={finderOccasion}
                      onChange={(e) => setFinderOccasion(e.target.value)}
                    >
                      {HERO_OCCASIONS.map((occ) => (
                        <option key={occ} value={occ}>
                          {occ}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* 2. Budget Range Select */}
                  <label className="lg:col-span-3 block">
                    <span className="block px-1 text-[11px] font-medium text-[#DFDFE8] mb-1.5">
                      Budget Range
                    </span>
                    <select
                      aria-label="Select budget range"
                      className="h-11 w-full rounded-xl border border-[#7E7F9A]/40 bg-[#272838] px-3.5 text-sm font-medium text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none cursor-pointer"
                      value={finderBudget}
                      onChange={(e) =>
                        setFinderBudget(e.target.value as BudgetRange)
                      }
                    >
                      {BUDGET_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* 3. Pincode / Area Input */}
                  <label className="lg:col-span-3 block">
                    <span className="block px-1 text-[11px] font-medium text-[#DFDFE8] mb-1.5">
                      Pincode or Area
                    </span>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F3DE8A]" />
                      <input
                        aria-label="Enter pincode or area"
                        className="h-11 w-full rounded-xl border border-[#7E7F9A]/40 bg-[#272838] pl-9 pr-3 text-sm text-[#F9F8F8] placeholder:text-[#B5B6CA] focus:border-[#F3DE8A] focus:outline-none"
                        placeholder="e.g., 110075 or Dwarka"
                        type="text"
                        value={finderPincode}
                        onChange={(e) => setFinderPincode(e.target.value)}
                      />
                    </div>
                  </label>

                  {/* 4. Primary CTA Button (10% Accent #F3DE8A + #272838 text = 14.8:1 contrast) */}
                  <div className="lg:col-span-3">
                    <Button
                      className="h-11 w-full rounded-xl bg-[#F3DE8A] px-5 text-sm font-semibold text-[#272838] hover:bg-[#F7E8A8] transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                      type="submit"
                    >
                      <span>Explore Setups</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </motion.form>

              {/* Trust Strip below Hero */}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#DFDFE8] tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#F9F8F8]">
                  <Star className="h-4 w-4 fill-[#F3DE8A] text-[#F3DE8A]" />
                  4.9★ Rated (1,200+ Setups)
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-[#EB9486]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#F3DE8A]" />
                  90-Min Express Setup
                </span>
                <span aria-hidden="true" className="hidden sm:inline text-[#EB9486]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#F3DE8A]" />
                  No Hidden Charges
                </span>
              </div>
            </div>
          </section>

          {/* 4. Curated Occasions Bento Grid (60% #272838 canvas) */}
          <section
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20"
            id="occasions"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#F3DE8A]">
                  Curated Themes · Styled in {selectedCity}
                </p>
                <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F9F8F8]">
                  Shop by Celebration
                </h2>
              </div>
              <button
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F3DE8A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                type="button"
                onClick={() => handleNavigateOccasion("All")}
              >
                <span>View All Occasions</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* 5-Card Asymmetric Bento Grid: 3 top (col-span-2 each) + 2 bottom (col-span-3 each) */}
            <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
              {BENTO_OCCASIONS.map((item) => (
                <button
                  key={item.id}
                  className={`group relative overflow-hidden rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A] cursor-pointer ${
                    item.wide
                      ? "md:col-span-3 h-[300px] sm:h-[340px]"
                      : "md:col-span-2 h-[320px] sm:h-[360px]"
                  }`}
                  type="button"
                  onClick={() => handleNavigateOccasion(item.occasionFilter)}
                >
                  <Image
                    alt={item.imageAlt}
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    fill
                    referrerPolicy="no-referrer"
                    src={item.image}
                  />
                  {/* High-Contrast Dark Scrim (>= 10:1 text contrast) */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                  <div className="relative z-10 flex h-full flex-col justify-end p-6">
                    {item.badge && (
                      <span className="text-[11px] font-semibold tracking-[0.12em] text-[#F3DE8A] uppercase">
                        {item.badge}
                      </span>
                    )}

                    <h3 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-[#F9F8F8] text-balance">
                      {item.title}
                    </h3>

                    {item.subtitle && (
                      <p className="mt-1.5 text-sm text-[#DFDFE8] max-w-md">
                        {item.subtitle}
                      </p>
                    )}

                    <div className="mt-4 flex items-center justify-between gap-3">
                      {item.priceTag ? (
                        <span className="font-mono text-sm font-semibold text-[#F9F8F8] tabular-nums">
                          {item.priceTag}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F3DE8A] group-hover:translate-x-0.5 transition-transform">
                          <span>{item.ctaLabel}</span>
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}

                      {item.priceTag && (
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#F3DE8A]/40 bg-[#272838]/70 text-[#F3DE8A] transition-colors group-hover:border-[#F3DE8A] group-hover:bg-[#F3DE8A] group-hover:text-[#272838]">
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* 5. Trending Packages Grid (30% #323347 structural surface band) */}
          <section
            className="border-t border-[#7E7F9A]/25 bg-[#2C2D40] py-16 sm:py-20"
            id="packages"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F3DE8A]">
                    Transparent All-Inclusive Pricing
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F9F8F8]">
                    Trending Packages
                  </h2>
                  {serviceNote && (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#F3DE8A]">
                      <Check className="h-3.5 w-3.5" />
                      {serviceNote}
                    </p>
                  )}
                </div>

                {/* Interactive Category Filter Control */}
                <div
                  aria-label="Filter setups by occasion"
                  className="flex items-center gap-1.5 overflow-x-auto pb-1"
                  role="tablist"
                >
                  {CATEGORY_TABS.map((tab) => {
                    const active = activeCategory === tab;
                    return (
                      <button
                        key={tab}
                        aria-selected={active}
                        className={`h-9 rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? "bg-[#EB9486] text-[#272838] font-semibold border border-[#7E7F9A]/50"
                            : "bg-[#323347]/70 text-[#DFDFE8] hover:bg-[#323347] hover:text-[#F9F8F8]"
                        }`}
                        role="tab"
                        type="button"
                        onClick={() => setActiveCategory(tab)}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Budget Filter Indicator */}
              {activeBudget !== "all" && (
                <div className="mb-6 flex items-center justify-between rounded-xl border border-[#7E7F9A]/35 bg-[#323347]/75 px-4 py-2.5 text-xs text-[#DFDFE8]">
                  <span>
                    Showing{" "}
                    <strong className="text-[#F9F8F8]">
                      {filteredPackages.length}
                    </strong>{" "}
                    setups for{" "}
                    <strong className="text-[#F3DE8A]">{activeCategory}</strong>{" "}
                    in budget{" "}
                    <strong className="text-[#F9F8F8]">
                      {
                        BUDGET_OPTIONS.find((b) => b.value === activeBudget)
                          ?.label
                      }
                    </strong>
                  </span>
                  <button
                    className="font-medium text-[#F3DE8A] hover:underline cursor-pointer"
                    type="button"
                    onClick={() => {
                      setActiveCategory("All");
                      setActiveBudget("all");
                      setServiceNote(null);
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              )}

              {filteredPackages.length === 0 ? (
                <div className="rounded-2xl border border-[#7E7F9A]/35 bg-[#323347]/60 p-10 text-center space-y-3">
                  <p className="font-display text-xl font-semibold text-[#F9F8F8]">
                    No setups match that exact combination yet.
                  </p>
                  <p className="text-sm text-[#DFDFE8]">
                    Try expanding your budget range or browse all available
                    celebration packages.
                  </p>
                  <div className="pt-2">
                    <Button
                      className="h-10 rounded-lg bg-[#F3DE8A] px-5 text-sm font-semibold text-[#272838]"
                      onPress={() => {
                        setActiveCategory("All");
                        setActiveBudget("all");
                      }}
                    >
                      Show All Packages
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {filteredPackages.map((pkg) => {
                    const isSaved = wishlist.includes(pkg.id);
                    const discountPct = Math.round(
                      ((pkg.mrp - pkg.price) / pkg.mrp) * 100
                    );

                    return (
                      <article
                        key={pkg.id}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]/65 transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#F3DE8A]/50"
                      >
                        {/* 4:3 Crisp Setup Photo with Contrast Scrim */}
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#272838]">
                          <Link
                            aria-label={`View details and customize ${pkg.title}`}
                            className="block h-full w-full"
                            href={`/packages/${pkg.id}`}
                          >
                            <Image
                              alt={pkg.imageAlt}
                              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                              fill
                              referrerPolicy="no-referrer"
                              src={pkg.image}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                          </Link>

                          {/* Top-Right Wishlist Heart Button */}
                          <button
                            aria-label={
                              isSaved
                                ? `Remove ${pkg.title} from wishlist`
                                : `Save ${pkg.title} to wishlist`
                            }
                            aria-pressed={isSaved}
                            className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#7E7F9A]/50 bg-[#272838]/75 backdrop-blur-sm text-[#F9F8F8] transition-colors hover:border-[#F3DE8A] cursor-pointer"
                            type="button"
                            onClick={() => toggleWishlist(pkg.id)}
                          >
                            <Heart
                              className={`h-4 w-4 transition-colors ${
                                isSaved
                                  ? "fill-[#EB9486] text-[#EB9486]"
                                  : "text-[#F9F8F8]"
                              }`}
                            />
                          </button>

                          {/* Bottom-Left Setup Duration & Discount */}
                          <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 text-xs text-[#F9F8F8]">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#272838]/80 border border-[#7E7F9A]/40 px-2.5 py-1 font-medium backdrop-blur-sm">
                              <Clock className="h-3 w-3 text-[#F3DE8A]" />
                              {pkg.duration}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-[#F3DE8A] tabular-nums">
                              {discountPct}% OFF
                            </span>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="flex flex-1 flex-col p-5">
                          <p className="text-[11px] font-medium text-[#B5B6CA]">
                            {pkg.occasion}
                          </p>
                          <Link
                            className="mt-1 text-base font-semibold leading-snug text-[#F9F8F8] hover:text-[#F3DE8A] transition-colors"
                            href={`/packages/${pkg.id}`}
                          >
                            <h3>{pkg.title}</h3>
                          </Link>

                          {/* 3 Bulleted Highlights */}
                          <ul className="mt-3.5 space-y-1.5 text-xs leading-relaxed text-[#DFDFE8] flex-1">
                            {pkg.highlights.map((point) => (
                              <li
                                key={point}
                                className="flex items-start gap-2"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#EB9486] shrink-0"
                                />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>

                          {/* Pricing + CTA */}
                          <div className="mt-5 border-t border-[#7E7F9A]/25 pt-4">
                            <div className="flex items-baseline gap-2.5 font-mono tabular-nums">
                              <span className="text-xl font-bold text-[#F3DE8A]">
                                {formatINR(pkg.price)}
                              </span>
                              <span className="text-xs text-[#B5B6CA] line-through">
                                {formatINR(pkg.mrp)}
                              </span>
                            </div>
                            <Link
                              className="mt-3.5 flex h-10 w-full items-center justify-center rounded-xl bg-[#F3DE8A] text-sm font-semibold text-[#272838] hover:bg-[#F7E8A8] transition-colors"
                              href={`/packages/${pkg.id}`}
                            >
                              View &amp; Book
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* 6. "How Himnts Works" (60% #272838 canvas with #323347 step cards) */}
          <section className="border-t border-[#7E7F9A]/25 bg-[#272838] py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl mb-10">
                <p className="text-xs font-medium tracking-wide text-[#F3DE8A]">
                  Zero Stress From Checkout to Reveal
                </p>
                <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F9F8F8]">
                  How Himnts Works
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {HOW_IT_WORKS_STEPS.map((step) => (
                  <div
                    key={step.number}
                    className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]/55 p-6 sm:p-7 flex flex-col justify-between"
                  >
                    <div>
                      <span className="font-mono text-2xl font-semibold text-[#F3DE8A] tabular-nums">
                        {step.number}
                      </span>
                      <h3 className="mt-4 text-lg font-semibold text-[#F9F8F8]">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#DFDFE8]">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 7. Real Celebrations & Customer Proof (30% #2C2D40 structural surface band) */}
          <section
            className="border-t border-[#7E7F9A]/25 bg-[#2C2D40] py-16 sm:py-20"
            id="gallery"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F3DE8A]">
                    Verified Homes Across Delhi NCR
                  </p>
                  <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F9F8F8]">
                    Real Celebrations &amp; Customer Proof
                  </h2>
                </div>
                <p className="text-sm text-[#B5B6CA] tabular-nums">
                  4.9 / 5 average across 1,240 verified room setups
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {TESTIMONIALS.map((review) => (
                  <article
                    key={review.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]/65"
                  >
                    {/* Finished Room Decoration Thumbnail with Scrim */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <Image
                        alt={review.imageAlt}
                        className="object-cover"
                        fill
                        referrerPolicy="no-referrer"
                        src={review.image}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between text-xs text-[#F9F8F8]">
                        <span className="font-medium">{review.occasion}</span>
                        <span
                          aria-label={`${review.rating} out of 5 stars`}
                          className="inline-flex items-center gap-0.5 text-[#F3DE8A]"
                        >
                          {Array.from({ length: review.rating }).map((_, i) => (
                            <Star
                              key={i}
                              className="h-3.5 w-3.5 fill-[#F3DE8A] text-[#F3DE8A]"
                            />
                          ))}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <p className="text-sm leading-relaxed text-[#F9F8F8]">
                        &ldquo;{review.quote}&rdquo;
                      </p>

                      <div className="mt-5 flex items-center justify-between border-t border-[#7E7F9A]/25 pt-4 text-xs">
                        <div>
                          <p className="font-semibold text-[#F9F8F8]">
                            {review.name}
                          </p>
                          <p className="text-[#B5B6CA] mt-0.5">
                            {review.neighborhood}
                          </p>
                        </div>
                        <span className="text-[#F3DE8A] font-medium">
                          Verified Buyer
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </main>

        {/* Mobile-Only Sticky Bottom Bar (compact <= 60px) */}
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#7E7F9A]/30 bg-[#272838]/95 px-4 py-2.5 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-3">
            <a
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#7E7F9A]/45 bg-[#323347] text-sm font-semibold text-[#F9F8F8] whitespace-nowrap"
              href="https://wa.me/919810000000?text=Hi%20Himnts!%20I%20want%20to%20book%20a%20setup."
              rel="noopener noreferrer"
              target="_blank"
            >
              <MessageCircle className="h-4 w-4 text-[#F3DE8A]" />
              <span>WhatsApp Us</span>
            </a>
            <button
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#F3DE8A] text-sm font-semibold text-[#272838] whitespace-nowrap cursor-pointer"
              type="button"
              onClick={() => scrollToSection("packages")}
            >
              <span>Browse Packages</span>
            </button>
          </div>
        </div>

        {/* Interactive Modals */}
        <BookingModal
          key={bookingModalState.instanceKey}
          initialArea={finderPincode}
          initialPackage={bookingModalState.pkg}
          isOpen={bookingModalState.open}
          selectedCity={selectedCity}
          onBookingConfirmed={(newOrder) => {
            setOrders((prev) => ({ ...prev, [newOrder.id]: newOrder }));
          }}
          onClose={() =>
            setBookingModalState((prev) => ({ ...prev, open: false }))
          }
          onTrackCreatedOrder={(orderId) => {
            setBookingModalState((prev) => ({ ...prev, open: false }));
            openTrackOrder(orderId);
          }}
        />

        <TrackOrderModal
          key={trackModalState.instanceKey}
          initialOrderId={trackModalState.orderId}
          isOpen={trackModalState.open}
          orders={orders}
          onClose={() =>
            setTrackModalState((prev) => ({ ...prev, open: false }))
          }
        />
      </div>
    </MotionConfig>
  );
}
