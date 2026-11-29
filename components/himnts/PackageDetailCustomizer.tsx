"use client";

import { useMemo, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
import { Button } from "@heroui/react";
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Expand,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Plug,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";

import {
  CITIES,
  formatINR,
  type DecorPackage,
} from "@/data/himnts-catalog";
import {
  CUSTOMIZER_ADDONS,
  CUSTOMIZER_TIME_SLOTS,
  PACKAGE_FAQS,
  type PackageDetail,
} from "@/data/himnts-package-details";

interface PackageDetailCustomizerProps {
  pkg: PackageDetail;
  similarPackages: DecorPackage[];
}

type InfoTab = "included" | "setup" | "photos";

interface LightboxMedia {
  src: StaticImageData;
  alt: string;
  caption: string;
}

interface ConfirmedSummary {
  orderId: string;
  customerName: string;
  phone: string;
  address: string;
  total: number;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatReadableDate(isoDate: string): string {
  if (!isoDate) return "Selected Date";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );
  return dateObj.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function createOrderId(): string {
  return `HMT-${String(Date.now()).slice(-4)}`;
}

export function PackageDetailCustomizer({
  pkg,
  similarPackages,
}: PackageDetailCustomizerProps) {
  const [selectedCity, setSelectedCity] = useState<string>(CITIES[0]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<InfoTab>("included");
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Step 1: Pincode, Date & Time Slot
  const [pincode, setPincode] = useState("110075");
  const [eventDate, setEventDate] = useState<string>(() => getTodayDateString());
  const [selectedSlot, setSelectedSlot] = useState<string>(
    CUSTOMIZER_TIME_SLOTS[2]
  );

  // Step 2: Interactive Add-Ons Accordion
  const [addonsOpen, setAddonsOpen] = useState(true);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [foilDigits, setFoilDigits] = useState("25");
  const [customNameText, setCustomNameText] = useState("");

  // FAQ Accordion
  const [openFaqId, setOpenFaqId] = useState<string>(PACKAGE_FAQS[0].id);

  // Lightbox Modal
  const [lightboxMedia, setLightboxMedia] = useState<LightboxMedia | null>(null);

  // Proceed to Book Checkout Modal
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmedBooking, setConfirmedBooking] =
    useState<ConfirmedSummary | null>(null);

  const activeImage = pkg.gallery[activeImageIdx] ?? pkg.gallery[0];

  const discountPct = Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100);

  const pincodeStatus = useMemo(() => {
    const cleaned = pincode.replace(/\D/g, "");
    if (cleaned.length === 0) {
      return {
        valid: false,
        state: "empty" as const,
        message: "Enter your 6-digit pincode to verify same-day decorator slots",
      };
    }
    if (cleaned.length < 6) {
      return {
        valid: false,
        state: "incomplete" as const,
        message: `Enter ${6 - cleaned.length} more digit${6 - cleaned.length === 1 ? "" : "s"} to check instant availability`,
      };
    }
    const isMetroExpress = /^(11|12|20|40|56|50|60)/.test(cleaned);
    if (isMetroExpress) {
      return {
        valid: true,
        state: "available" as const,
        message: "Available for Same-Day Setup ✓",
      };
    }
    return {
      valid: true,
      state: "nextday" as const,
      message: "Available for Next-Day Scheduled Setup ✓",
    };
  }, [pincode]);

  const selectedAddonObjects = useMemo(
    () => CUSTOMIZER_ADDONS.filter((a) => selectedAddons.includes(a.id)),
    [selectedAddons]
  );

  const addonsTotal = useMemo(
    () => selectedAddonObjects.reduce((sum, item) => sum + item.price, 0),
    [selectedAddonObjects]
  );

  const totalPrice = pkg.price + addonsTotal;

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePrevImage = () => {
    setActiveImageIdx((prev) =>
      prev === 0 ? pkg.gallery.length - 1 : prev - 1
    );
  };

  const handleNextImage = () => {
    setActiveImageIdx((prev) =>
      prev === pkg.gallery.length - 1 ? 0 : prev + 1
    );
  };

  const whatsappUrl = useMemo(() => {
    const addonLines = selectedAddonObjects.map((addon) => {
      if (addon.id === "foil-age-numbers") {
        const digits = foilDigits.trim() || "TBD";
        return `• ${addon.title} (Digits: ${digits}) (+${formatINR(addon.price)})`;
      }
      if (addon.id === "custom-name-neon") {
        const name = customNameText.trim() || "TBD";
        return `• ${addon.title} (Name: ${name}) (+${formatINR(addon.price)})`;
      }
      return `• ${addon.title} (+${formatINR(addon.price)})`;
    });

    const lines = [
      `Hi Himnts! I want to customize & book "${pkg.title}".`,
      `Date: ${formatReadableDate(eventDate)}`,
      `Time Slot: ${selectedSlot}`,
      `Pincode: ${pincode || "Not entered"} (${selectedCity})`,
      addonLines.length > 0
        ? `Selected Add-Ons:\n${addonLines.join("\n")}`
        : "Selected Add-Ons: None",
      `Estimated Total: ${formatINR(totalPrice)}`,
    ];

    return `https://wa.me/919810000000?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [
    pkg.title,
    eventDate,
    selectedSlot,
    pincode,
    selectedCity,
    selectedAddonObjects,
    foilDigits,
    customNameText,
    totalPrice,
  ]);

  const handleProceedToBook = () => {
    setConfirmedBooking(null);
    setCheckoutError("");
    setCheckoutOpen(true);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setCheckoutError("Please enter your full name.");
      return;
    }
    if (!/^\+?[\d\s-]{8,15}$/.test(customerPhone.trim())) {
      setCheckoutError("Please enter a valid 10-digit WhatsApp or phone number.");
      return;
    }
    if (!customerAddress.trim()) {
      setCheckoutError("Please enter your house/flat number and locality.");
      return;
    }

    setCheckoutError("");
    setConfirmedBooking({
      orderId: createOrderId(),
      customerName: customerName.trim(),
      phone: customerPhone.trim(),
      address: customerAddress.trim(),
      total: totalPrice,
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#272838] text-[#F9F8F8] selection:bg-[#EB9486]/30 selection:text-[#F9F8F8]">
        {/* Sticky Navigation Header (Slate Indigo #272838 + #7E7F9A Hairline) */}
        <header className="sticky top-0 z-40 w-full border-b border-[#7E7F9A]/30 bg-[#272838]/92 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
            {/* Zone 1: Brand Mark + Wordmark */}
            <Link
              className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A]"
              href="/"
            >
              <span
                aria-hidden="true"
                className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#323347] transition-transform duration-200 group-hover:scale-105"
              >
                <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] border-2 border-[#F3DE8A]" />
                <span className="absolute h-1.5 w-1.5 rounded-full bg-[#EB9486]" />
              </span>
              <span className="font-display text-xl font-semibold tracking-tight text-[#F9F8F8]">
                Himnts
              </span>
            </Link>

            {/* Zone 2: Concise Single-Line Navigation Links */}
            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex items-center gap-7"
            >
              {[
                { label: "Home", href: "/" },
                { label: "Birthdays", href: "/#packages" },
                { label: "Anniversaries", href: "/#packages" },
                { label: "Custom Setups", href: "/#packages" },
                { label: "Real Gallery", href: "/#gallery" },
              ].map((item) => (
                <Link
                  key={item.label}
                  className="whitespace-nowrap shrink-0 text-sm font-medium text-[#DFDFE8] transition-colors duration-150 hover:text-[#F9F8F8] hover:underline underline-offset-8 decoration-[#F3DE8A]"
                  href={item.href}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Zone 3: City Selector & Concierge */}
            <div className="flex items-center gap-2.5 shrink-0">
              <label className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#7E7F9A]/30 bg-[#323347] px-3 h-9 text-xs font-medium text-[#F9F8F8]">
                <MapPin className="h-3.5 w-3.5 text-[#F3DE8A] shrink-0" />
                <span className="sr-only">Service City</span>
                <select
                  aria-label="Select city"
                  className="bg-transparent text-xs font-medium text-[#F9F8F8] focus:outline-none cursor-pointer"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                >
                  {CITIES.map((city) => (
                    <option key={city} className="bg-[#323347]" value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </label>

              <a
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#7E7F9A]/30 bg-[#323347] px-3.5 text-xs font-semibold text-[#F9F8F8] transition-colors hover:border-[#F3DE8A]/60 hover:text-[#F3DE8A] whitespace-nowrap shrink-0"
                href={whatsappUrl}
                rel="noopener noreferrer"
                target="_blank"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline">WhatsApp Desk</span>
              </a>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-14 lg:pb-16">
          {/* Breadcrumb Navigation */}
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#B5B6CA]"
          >
            <Link
              className="transition-colors hover:text-[#F9F8F8] whitespace-nowrap"
              href="/"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#7E7F9A] shrink-0" />
            <Link
              className="transition-colors hover:text-[#F9F8F8] whitespace-nowrap"
              href="/#packages"
            >
              {pkg.breadcrumbCategory}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#7E7F9A] shrink-0" />
            <span
              aria-current="page"
              className="font-medium text-[#F9F8F8] truncate max-w-[240px] sm:max-w-none"
            >
              {pkg.title}
            </span>
          </nav>

          {/* Desktop 2-Column Sticky Split (7 cols Left / 5 cols Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* LEFT COLUMN (7 cols — Visuals & Proof) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Primary 4:3 High-Resolution Image Viewer */}
              <section aria-label="Package photo gallery" className="space-y-3.5">
                <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeImage.id}
                      animate={{ opacity: 1 }}
                      className="relative h-full w-full"
                      exit={{ opacity: 0 }}
                      initial={{ opacity: 0.4 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Image
                        alt={activeImage.alt}
                        className="object-cover"
                        fill
                        priority
                        referrerPolicy="no-referrer"
                        src={activeImage.src}
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Measured Bottom Gradient Scrim for Legible Caption */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                  {/* Top-Right Quick Actions: Wishlist + Zoom */}
                  <div className="absolute right-3.5 top-3.5 z-10 flex items-center gap-2">
                    <button
                      aria-label={
                        isWishlisted
                          ? `Remove ${pkg.title} from saved setups`
                          : `Save ${pkg.title}`
                      }
                      aria-pressed={isWishlisted}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#7E7F9A]/30 bg-[#272838]/80 text-[#F9F8F8] backdrop-blur-sm transition-colors hover:border-[#F3DE8A] cursor-pointer"
                      type="button"
                      onClick={() => setIsWishlisted((prev) => !prev)}
                    >
                      <Heart
                        className={`h-4 w-4 transition-colors ${
                          isWishlisted
                            ? "fill-[#EB9486] text-[#EB9486]"
                            : "text-[#F9F8F8]"
                        }`}
                      />
                    </button>
                    <button
                      aria-label="Inspect photo in full screen"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#7E7F9A]/30 bg-[#272838]/80 text-[#F9F8F8] backdrop-blur-sm transition-colors hover:border-[#F3DE8A] cursor-pointer"
                      type="button"
                      onClick={() =>
                        setLightboxMedia({
                          src: activeImage.src,
                          alt: activeImage.alt,
                          caption: activeImage.caption,
                        })
                      }
                    >
                      <Expand className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Prev / Next Gallery Arrows */}
                  <button
                    aria-label="Previous setup photo"
                    className="absolute left-3.5 top-1/2 z-10 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#7E7F9A]/30 bg-[#272838]/80 text-[#F9F8F8] backdrop-blur-sm transition-colors hover:border-[#F3DE8A] hover:text-[#F3DE8A] cursor-pointer"
                    type="button"
                    onClick={handlePrevImage}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    aria-label="Next setup photo"
                    className="absolute right-3.5 top-1/2 z-10 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#7E7F9A]/30 bg-[#272838]/80 text-[#F9F8F8] backdrop-blur-sm transition-colors hover:border-[#F3DE8A] hover:text-[#F3DE8A] cursor-pointer"
                    type="button"
                    onClick={handleNextImage}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Bottom Caption & Frame Counter */}
                  <div className="absolute bottom-3.5 left-4 right-4 z-10 flex items-center justify-between gap-4 text-xs sm:text-sm">
                    <p className="font-medium text-[#F9F8F8] truncate">
                      {activeImage.caption}
                    </p>
                    <span className="font-mono text-xs text-[#F3DE8A] tabular-nums shrink-0">
                      {activeImageIdx + 1} / {pkg.gallery.length}
                    </span>
                  </div>
                </div>

                {/* Thumbnail Switcher Strip */}
                <div className="grid grid-cols-4 gap-3">
                  {pkg.gallery.map((thumb, index) => {
                    const isActive = index === activeImageIdx;
                    return (
                      <button
                        key={thumb.id}
                        aria-label={`View photo ${index + 1}: ${thumb.caption}`}
                        aria-pressed={isActive}
                        className={`relative aspect-[4/3] overflow-hidden rounded-xl border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A] ${
                          isActive
                            ? "border-[#F3DE8A] ring-2 ring-[#F3DE8A]/40 opacity-100"
                            : "border-[#7E7F9A]/30 opacity-65 hover:opacity-100 hover:border-[#7E7F9A]/50"
                        }`}
                        type="button"
                        onClick={() => setActiveImageIdx(index)}
                      >
                        <Image
                          alt={thumb.alt}
                          className="object-cover"
                          fill
                          referrerPolicy="no-referrer"
                          src={thumb.src}
                        />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Tabbed Information Panel (role="tablist") */}
              <section
                aria-label="Package specifications and customer photos"
                className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden"
              >
                {/* Tab Bar */}
                <div
                  aria-label="Package details tabs"
                  className="flex items-center border-b border-[#7E7F9A]/30 bg-[#1F202E] overflow-x-auto"
                  role="tablist"
                >
                  {(
                    [
                      { id: "included", label: "What's Included" },
                      { id: "setup", label: "Setup & Venue Info" },
                      { id: "photos", label: "Real Customer Photos" },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        aria-controls={`panel-${tab.id}`}
                        aria-selected={selected}
                        className={`relative flex-1 min-w-max px-5 py-4 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F3DE8A] ${
                          selected
                            ? "text-[#F9F8F8] bg-[#323347]"
                            : "text-[#B5B6CA] hover:text-[#F9F8F8]"
                        }`}
                        id={`tab-${tab.id}`}
                        role="tab"
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                      >
                        <span>{tab.label}</span>
                        {selected && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-0.5 bg-[#F3DE8A]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panels */}
                <div className="p-6 sm:p-7">
                  {/* Tab 1: What's Included */}
                  {activeTab === "included" && (
                    <div
                      aria-labelledby="tab-included"
                      id="panel-included"
                      role="tabpanel"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                        <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                          Everything Delivered &amp; Styled On-Site
                        </h2>
                        <span className="text-xs font-medium text-[#B5B6CA]">
                          Zero hidden material or labour fees
                        </span>
                      </div>

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                        {pkg.whatsIncluded.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-3 text-sm leading-relaxed text-[#DFDFE8]"
                          >
                            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#7E7F9A]/30 pt-5 text-xs text-[#B5B6CA]">
                        <span className="inline-flex items-center gap-1.5 text-[#DFDFE8]">
                          <ShieldCheck className="h-4 w-4 text-[#F3DE8A]" />
                          100% On-Time Setup Guarantee
                        </span>
                        <span aria-hidden="true" className="text-[#7E7F9A]">
                          ·
                        </span>
                        <span>All latex &amp; chrome balloons stay with you</span>
                        <span aria-hidden="true" className="text-[#7E7F9A]">
                          ·
                        </span>
                        <span>Next-day complimentary prop pickup</span>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Setup & Venue Info */}
                  {activeTab === "setup" && (
                    <div
                      aria-labelledby="tab-setup"
                      className="space-y-6"
                      id="panel-setup"
                      role="tabpanel"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-4">
                          <div className="flex items-center gap-2 text-xs font-medium text-[#B5B6CA]">
                            <Clock className="h-4 w-4 text-[#F3DE8A]" />
                            <span>Setup Time</span>
                          </div>
                          <p className="mt-2 font-mono text-lg font-semibold text-[#F9F8F8] tabular-nums">
                            {pkg.setupInfo.setupTime}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-4">
                          <div className="flex items-center gap-2 text-xs font-medium text-[#B5B6CA]">
                            <Maximize2 className="h-4 w-4 text-[#F3DE8A]" />
                            <span>Space Required</span>
                          </div>
                          <p className="mt-2 font-mono text-lg font-semibold text-[#F9F8F8] tabular-nums">
                            {pkg.setupInfo.spaceRequired}
                          </p>
                        </div>

                        <div className="rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-4">
                          <div className="flex items-center gap-2 text-xs font-medium text-[#B5B6CA]">
                            <ShieldCheck className="h-4 w-4 text-emerald-400" />
                            <span>Wall Protection</span>
                          </div>
                          <p className="mt-2 text-sm font-semibold text-emerald-400">
                            Wall-Safe Adhesive Guarantee
                          </p>
                        </div>
                      </div>

                      <div className="space-y-4 border-t border-[#7E7F9A]/30 pt-5 text-sm">
                        <div className="flex items-start gap-3">
                          <ShieldCheck className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-[#F9F8F8]">
                              Wall-Safe Adhesive Guarantee
                            </p>
                            <p className="mt-1 text-[#B5B6CA] leading-relaxed">
                              {pkg.setupInfo.wallSafety}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <Plug className="h-4.5 w-4.5 text-[#F3DE8A] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-[#F9F8F8]">
                              Power &amp; Outlet Requirement
                            </p>
                            <p className="mt-1 text-[#B5B6CA] leading-relaxed">
                              {pkg.setupInfo.powerRequired}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3">
                          <RotateCcw className="h-4.5 w-4.5 text-[#F3DE8A] shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-[#F9F8F8]">
                              Rented Prop Dismantle
                            </p>
                            <p className="mt-1 text-[#B5B6CA] leading-relaxed">
                              {pkg.setupInfo.rentedItemsNote}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 3: Real Customer Photos */}
                  {activeTab === "photos" && (
                    <div
                      aria-labelledby="tab-photos"
                      id="panel-photos"
                      role="tabpanel"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                        <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                          Unedited Photos From Real Homes
                        </h2>
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#B5B6CA]">
                          <Camera className="h-3.5 w-3.5 text-[#F3DE8A]" />
                          Exact package photographed by verified customers
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {pkg.customerPhotos.map((photo) => (
                          <button
                            key={photo.id}
                            className="group flex flex-col overflow-hidden rounded-xl border border-[#7E7F9A]/30 bg-[#272838] text-left transition-colors hover:border-[#F3DE8A]/60 cursor-pointer"
                            type="button"
                            onClick={() =>
                              setLightboxMedia({
                                src: photo.src,
                                alt: photo.alt,
                                caption: `${photo.customerName} · ${photo.location} (${photo.celebration})`,
                              })
                            }
                          >
                            <div className="relative aspect-[4/3] w-full overflow-hidden">
                              <Image
                                alt={photo.alt}
                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                fill
                                referrerPolicy="no-referrer"
                                src={photo.src}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                              <span className="absolute bottom-2.5 left-3 right-3 text-[11px] font-medium text-[#F9F8F8] truncate">
                                {photo.celebration}
                              </span>
                            </div>
                            <div className="p-3.5">
                              <p className="text-xs font-semibold text-[#F9F8F8]">
                                {photo.customerName}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[#B5B6CA]">
                                {photo.location} · {photo.dateLabel}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN (5 cols — Sticky Booking & Customizer Card) */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24">
              <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 sm:p-7 shadow-2xl space-y-6">
                {/* Package Header: H1, Rating Badge & Dynamic Price */}
                <div className="space-y-3 border-b border-[#7E7F9A]/30 pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DFDFE8] tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#F3DE8A] text-[#F3DE8A]" />
                      <strong className="text-[#F9F8F8]">{pkg.rating}</strong>
                      <span aria-hidden="true" className="text-[#7E7F9A]">
                        •
                      </span>
                      <span>{pkg.verifiedSetups} Verified Setups</span>
                    </span>
                    <span className="text-xs font-medium text-[#F3DE8A]">
                      {pkg.setupInfo.setupTime} setup
                    </span>
                  </div>

                  <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-tight tracking-tight text-[#F9F8F8] text-balance">
                    {pkg.title}
                  </h1>

                  <p className="text-sm leading-relaxed text-[#B5B6CA]">
                    {pkg.shortDescription}
                  </p>

                  {/* Dynamic Price Row */}
                  <div className="flex flex-wrap items-baseline gap-3 pt-1 font-mono tabular-nums">
                    <span className="text-3xl font-bold text-[#F9F8F8]">
                      {formatINR(totalPrice)}
                    </span>
                    <span className="text-base text-[#A3A4BA] line-through">
                      {formatINR(pkg.mrp + addonsTotal)}
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#F3DE8A]/15 border border-[#F3DE8A]/40 px-2 py-0.5 text-xs font-semibold text-[#F3DE8A]">
                      {discountPct}% OFF
                    </span>
                  </div>

                  {addonsTotal > 0 && (
                    <p className="text-xs text-[#DFDFE8] tabular-nums">
                      Base setup {formatINR(pkg.price)} +{" "}
                      <span className="text-[#F3DE8A] font-medium">
                        {selectedAddonObjects.length} add-on
                        {selectedAddonObjects.length > 1 ? "s" : ""} (
                        {formatINR(addonsTotal)})
                      </span>
                    </p>
                  )}
                </div>

                {/* STEP 1: Pincode & Date Lock */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#F9F8F8]">
                      1. Lock Your Pincode &amp; Arrival Slot
                    </h2>
                    <span className="text-xs text-[#B5B6CA]">
                      {selectedCity}
                    </span>
                  </div>

                  {/* Pincode Input + Instant Status Badge */}
                  <div>
                    <label
                      className="block text-xs font-medium text-[#DFDFE8] mb-1.5"
                      htmlFor="pdp-pincode"
                    >
                      Delivery Pincode
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F3DE8A]" />
                      <input
                        className="h-11 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] pl-10 pr-4 font-mono text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                        id="pdp-pincode"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit pincode (e.g. 110075)"
                        type="text"
                        value={pincode}
                        onChange={(e) =>
                          setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                      />
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      {pincodeStatus.state === "available" ||
                      pincodeStatus.state === "nextday" ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/12 border border-emerald-500/30 px-2.5 py-1 text-xs font-medium text-emerald-400">
                          <Check className="h-3.5 w-3.5" />
                          <span>{pincodeStatus.message}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#B5B6CA]">
                          {pincodeStatus.message}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Event Date Picker */}
                  <div>
                    <label
                      className="block text-xs font-medium text-[#DFDFE8] mb-1.5"
                      htmlFor="pdp-event-date"
                    >
                      Celebration Date
                    </label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F3DE8A]" />
                      <input
                        className="h-11 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] pl-10 pr-4 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none [color-scheme:dark]"
                        id="pdp-event-date"
                        min={getTodayDateString()}
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Time Slot Selector Pills */}
                  <div>
                    <p className="text-xs font-medium text-[#DFDFE8] mb-2">
                      Select 2-Hour Decorator Arrival Slot
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {CUSTOMIZER_TIME_SLOTS.map((slot) => {
                        const isSelected = selectedSlot === slot;
                        return (
                          <button
                            key={slot}
                            aria-pressed={isSelected}
                            className={`h-10 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A] ${
                              isSelected
                                ? "border-[#F3DE8A] bg-[#F3DE8A]/15 text-[#F9F8F8] font-semibold"
                                : "border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#7E7F9A]/50 hover:text-[#F9F8F8]"
                            }`}
                            type="button"
                            onClick={() => setSelectedSlot(slot)}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* STEP 2: Interactive Add-Ons Accordion */}
                <div className="rounded-xl border border-[#7E7F9A]/30 bg-[#272838] overflow-hidden">
                  <button
                    aria-expanded={addonsOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#323347]/70 cursor-pointer"
                    type="button"
                    onClick={() => setAddonsOpen((open) => !open)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="h-4 w-4 text-[#F3DE8A] shrink-0" />
                      <span className="text-sm font-semibold text-[#F9F8F8] truncate">
                        2. Personalize with Add-Ons
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs text-[#F3DE8A] tabular-nums">
                        {selectedAddonObjects.length > 0
                          ? `+${formatINR(addonsTotal)}`
                          : "Optional"}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#B5B6CA] transition-transform duration-200 ${
                          addonsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {addonsOpen && (
                    <div className="divide-y divide-[#7E7F9A]/25 border-t border-[#7E7F9A]/30">
                      {CUSTOMIZER_ADDONS.map((addon) => {
                        const checked = selectedAddons.includes(addon.id);
                        return (
                          <div
                            key={addon.id}
                            className={`p-3.5 transition-colors ${
                              checked ? "bg-[#1F202E]" : "bg-[#272838]"
                            }`}
                          >
                            <label className="flex items-start gap-3 cursor-pointer">
                              <input
                                checked={checked}
                                className="sr-only"
                                type="checkbox"
                                onChange={() => toggleAddon(addon.id)}
                              />
                              <span
                                aria-hidden="true"
                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                  checked
                                    ? "border-[#F3DE8A] bg-[#F3DE8A] text-[#272838]"
                                    : "border-[#7E7F9A]/45 bg-[#323347]"
                                }`}
                              >
                                {checked && (
                                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                                )}
                              </span>

                              {/* Add-on Thumbnail */}
                              <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg border border-[#7E7F9A]/30 bg-[#323347]">
                                <Image
                                  alt={addon.imageAlt}
                                  className="object-cover"
                                  fill
                                  referrerPolicy="no-referrer"
                                  src={addon.image}
                                />
                              </div>

                              {/* Title + Price */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-xs sm:text-sm font-medium text-[#F9F8F8] leading-snug">
                                    {addon.title}
                                  </span>
                                  <span className="font-mono text-xs sm:text-sm font-semibold text-[#F3DE8A] tabular-nums shrink-0">
                                    + {formatINR(addon.price)}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-[#B5B6CA] leading-snug">
                                  {addon.subtitle}
                                </p>
                              </div>
                            </label>

                            {/* Dynamic Input for Foil Age Number Balloons */}
                            {checked && addon.inputType === "digits" && (
                              <div className="mt-3 pl-8 flex items-center gap-3">
                                <label
                                  className="text-xs font-medium text-[#DFDFE8] whitespace-nowrap"
                                  htmlFor="addon-foil-digits"
                                >
                                  {addon.inputLabel}:
                                </label>
                                <input
                                  className="h-9 w-24 rounded-lg border border-[#F3DE8A]/60 bg-[#323347] px-3 font-mono text-sm font-semibold text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                                  id="addon-foil-digits"
                                  inputMode="numeric"
                                  maxLength={2}
                                  placeholder={addon.inputPlaceholder}
                                  type="text"
                                  value={foilDigits}
                                  onChange={(e) =>
                                    setFoilDigits(
                                      e.target.value.replace(/\D/g, "").slice(0, 2)
                                    )
                                  }
                                />
                                <span className="text-[11px] text-[#B5B6CA]">
                                  1–2 digits included
                                </span>
                              </div>
                            )}

                            {/* Dynamic Input for Custom Name Neon / Acrylic Board */}
                            {checked && addon.inputType === "text" && (
                              <div className="mt-3 pl-8">
                                <label
                                  className="block text-xs font-medium text-[#DFDFE8] mb-1"
                                  htmlFor="addon-custom-name"
                                >
                                  {addon.inputLabel}
                                </label>
                                <input
                                  className="h-9 w-full rounded-lg border border-[#F3DE8A]/60 bg-[#323347] px-3 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
                                  id="addon-custom-name"
                                  maxLength={24}
                                  placeholder={addon.inputPlaceholder}
                                  type="text"
                                  value={customNameText}
                                  onChange={(e) =>
                                    setCustomNameText(e.target.value)
                                  }
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Dual Conversion CTAs */}
                <div className="space-y-3 pt-1">
                  {/* Primary Full-Width CTA: Rose-Coral #EB9486 */}
                  <Button
                    className="h-12 w-full rounded-xl bg-[#EB9486] px-5 text-sm sm:text-base font-semibold text-[#272838] hover:bg-[#F2A79B] transition-colors flex items-center justify-center gap-2 whitespace-nowrap tabular-nums"
                    onPress={handleProceedToBook}
                  >
                    <span>Proceed to Book ({formatINR(totalPrice)})</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>

                  {/* Secondary Full-Width CTA: Customize on WhatsApp */}
                  <a
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-5 text-sm font-semibold text-[#F9F8F8] transition-colors hover:border-emerald-500/60 hover:bg-emerald-500/10 whitespace-nowrap"
                    href={whatsappUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-400" />
                    <span>Customize on WhatsApp</span>
                  </a>
                </div>

                {/* Inline Reassurance Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#7E7F9A]/30 pt-4 text-[11px] text-[#B5B6CA]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    Free rescheduling up to 6 hrs prior
                  </span>
                  <span>Pay online or after setup</span>
                </div>
              </div>
            </aside>
          </div>

          {/* BOTTOM SECTION 1: "Customers Also Loved" 4-Card Similar Packages Grid */}
          <section className="mt-20 border-t border-[#7E7F9A]/30 pt-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-medium text-[#F3DE8A]">
                  Handpicked Alternatives · Same-Day Ready
                </p>
                <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F9F8F8]">
                  Customers Also Loved
                </h2>
              </div>
              <Link
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F3DE8A] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                href="/#packages"
              >
                <span>Browse All Packages</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarPackages.map((item) => {
                const itemDiscount = Math.round(
                  ((item.mrp - item.price) / item.mrp) * 100
                );
                return (
                  <Link
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#F3DE8A]/60"
                    href={`/packages/${item.id}`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#272838]">
                      <Image
                        alt={item.imageAlt}
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        fill
                        referrerPolicy="no-referrer"
                        src={item.image}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
                      <div className="absolute bottom-3 left-3.5 right-3.5 z-10 flex items-center justify-between text-xs text-[#F9F8F8]">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Clock className="h-3.5 w-3.5 text-[#F3DE8A]" />
                          {item.duration}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#F3DE8A] tabular-nums">
                          {itemDiscount}% OFF
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-[11px] font-medium text-[#B5B6CA]">
                        {item.occasion}
                      </p>
                      <h3 className="mt-1 text-base font-semibold leading-snug text-[#F9F8F8] group-hover:text-[#F3DE8A] transition-colors">
                        {item.title}
                      </h3>

                      <div className="mt-auto pt-4 flex items-center justify-between border-t border-[#7E7F9A]/30">
                        <div className="flex items-baseline gap-2 font-mono tabular-nums">
                          <span className="text-lg font-bold text-[#F9F8F8]">
                            {formatINR(item.price)}
                          </span>
                          <span className="text-xs text-[#A3A4BA] line-through">
                            {formatINR(item.mrp)}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#EB9486]">
                          <span>Customize</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* BOTTOM SECTION 2: Compact FAQ Accordion */}
          <section className="mt-16 border-t border-[#7E7F9A]/30 pt-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-4 space-y-3">
                <p className="text-xs font-medium text-[#F3DE8A]">
                  Before You Book
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F9F8F8]">
                  Frequently Asked Questions
                </h2>
                <p className="text-sm leading-relaxed text-[#B5B6CA]">
                  Clear answers on wall protection, decorator arrival windows,
                  and hassle-free rescheduling.
                </p>
                <a
                  className="inline-flex items-center gap-2 pt-2 text-sm font-medium text-[#F9F8F8] hover:text-[#F3DE8A] transition-colors"
                  href="tel:+919810000000"
                >
                  <Phone className="h-4 w-4 text-[#F3DE8A]" />
                  <span className="tabular-nums">
                    Need help? Call +91 98100 00000
                  </span>
                </a>
              </div>

              <div className="lg:col-span-8 divide-y divide-[#7E7F9A]/25 rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
                {PACKAGE_FAQS.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div key={faq.id}>
                      <button
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 text-left transition-colors hover:bg-[#1F202E] cursor-pointer"
                        type="button"
                        onClick={() =>
                          setOpenFaqId((prev) =>
                            prev === faq.id ? "" : faq.id
                          )
                        }
                      >
                        <span className="text-sm sm:text-base font-medium text-[#F9F8F8]">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-[#B5B6CA] shrink-0 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-[#F3DE8A]" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 sm:px-6 pb-5 text-sm leading-relaxed text-[#DFDFE8]">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </main>

        {/* Compact Mobile Sticky Bottom Bar (<= 60px height) */}
        <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#7E7F9A]/30 bg-[#272838]/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#B5B6CA] truncate">
                {selectedSlot} · {formatReadableDate(eventDate)}
              </p>
              <p className="font-mono text-lg font-bold text-[#F9F8F8] tabular-nums">
                {formatINR(totalPrice)}
              </p>
            </div>
            <Button
              className="h-11 rounded-xl bg-[#EB9486] px-5 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] whitespace-nowrap shrink-0"
              onPress={handleProceedToBook}
            >
              Proceed to Book →
            </Button>
          </div>
        </div>

        {/* Fullscreen Image Lightbox Modal */}
        {lightboxMedia && (
          <div
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
            role="dialog"
            onClick={() => setLightboxMedia(null)}
          >
            <div
              className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                aria-label="Close image preview"
                className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#7E7F9A]/30 bg-[#272838]/85 text-[#F9F8F8] hover:border-[#F3DE8A] cursor-pointer"
                type="button"
                onClick={() => setLightboxMedia(null)}
              >
                <X className="h-5 w-5" />
              </button>
              <div className="relative aspect-[4/3] w-full bg-[#272838]">
                <Image
                  alt={lightboxMedia.alt}
                  className="object-contain"
                  fill
                  referrerPolicy="no-referrer"
                  src={lightboxMedia.src}
                />
              </div>
              <div className="border-t border-[#7E7F9A]/30 px-5 py-3.5 text-sm text-[#DFDFE8]">
                {lightboxMedia.caption}
              </div>
            </div>
          </div>
        )}

        {/* Instant Booking Checkout Modal */}
        {checkoutOpen && (
          <div
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
            role="dialog"
          >
            <div className="relative my-auto w-full max-w-lg rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
                <div>
                  <p className="text-xs font-medium text-[#F3DE8A]">
                    {selectedCity} · Pincode {pincode || "TBD"}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#F9F8F8]">
                    {confirmedBooking
                      ? "Decorator Slot Locked"
                      : "Confirm Your Celebration Slot"}
                  </h2>
                </div>
                <button
                  aria-label="Close booking dialog"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:text-[#F9F8F8] cursor-pointer"
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {confirmedBooking ? (
                <div className="p-6 space-y-5">
                  <div className="flex items-start gap-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-[#F9F8F8]">
                        Booking confirmed for {confirmedBooking.customerName}!
                      </p>
                      <p className="mt-1 text-xs text-[#DFDFE8]">
                        Reference ID:{" "}
                        <span className="font-mono font-semibold text-[#F3DE8A]">
                          {confirmedBooking.orderId}
                        </span>{" "}
                        — Our stylist will message you on WhatsApp 45 mins
                        before arrival.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-4 text-xs sm:text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#B5B6CA]">Setup</span>
                      <span className="font-medium text-[#F9F8F8] text-right">
                        {pkg.title}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#B5B6CA]">Date &amp; Slot</span>
                      <span className="font-medium text-[#F9F8F8] tabular-nums text-right">
                        {formatReadableDate(eventDate)} · {selectedSlot}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-[#B5B6CA]">Venue</span>
                      <span className="font-medium text-[#F9F8F8] text-right">
                        {confirmedBooking.address} ({pincode})
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-[#7E7F9A]/30 pt-2.5">
                      <span className="font-medium text-[#DFDFE8]">
                        Total Payable
                      </span>
                      <span className="font-mono text-base font-bold text-[#F3DE8A] tabular-nums">
                        {formatINR(confirmedBooking.total)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] text-sm font-semibold text-[#F9F8F8] hover:border-emerald-500/60"
                      href={whatsappUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-400" />
                      <span>Send Details on WhatsApp</span>
                    </a>
                    <Button
                      className="h-11 flex-1 rounded-xl bg-[#EB9486] text-sm font-semibold text-[#272838] hover:bg-[#F2A79B]"
                      onPress={() => setCheckoutOpen(false)}
                    >
                      Done
                    </Button>
                  </div>
                </div>
              ) : (
                <form className="p-6 space-y-4" onSubmit={handleConfirmBooking}>
                  {/* Customized Order Summary */}
                  <div className="rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-semibold text-sm text-[#F9F8F8]">
                        {pkg.title}
                      </span>
                      <span className="font-mono font-semibold text-[#F9F8F8] tabular-nums">
                        {formatINR(pkg.price)}
                      </span>
                    </div>
                    <p className="text-[#B5B6CA] tabular-nums">
                      {formatReadableDate(eventDate)} · {selectedSlot} · Pincode{" "}
                      {pincode || "Pending"}
                    </p>
                    {selectedAddonObjects.length > 0 && (
                      <div className="border-t border-[#7E7F9A]/30 pt-2 space-y-1">
                        {selectedAddonObjects.map((addon) => (
                          <div
                            key={addon.id}
                            className="flex items-center justify-between text-[#DFDFE8]"
                          >
                            <span>
                              {addon.title}
                              {addon.id === "foil-age-numbers" && foilDigits
                                ? ` (#${foilDigits})`
                                : ""}
                              {addon.id === "custom-name-neon" &&
                              customNameText.trim()
                                ? ` ("${customNameText.trim()}")`
                                : ""}
                            </span>
                            <span className="font-mono text-[#F3DE8A] tabular-nums">
                              +{formatINR(addon.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="block">
                      <span className="text-xs font-medium text-[#DFDFE8]">
                        Your Full Name
                      </span>
                      <input
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
                        placeholder="e.g., Ananya Verma"
                        required
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-[#DFDFE8]">
                        WhatsApp / Mobile Number
                      </span>
                      <input
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                        placeholder="+91 98100 12345"
                        required
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-medium text-[#DFDFE8]">
                        Complete Home / Venue Address
                      </span>
                      <input
                        className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
                        placeholder="Flat 402, Lotus Apartments, Dwarka Sector 12"
                        required
                        type="text"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                      />
                    </label>
                  </div>

                  {checkoutError && (
                    <p className="rounded-lg border border-[#EB9486]/40 bg-[#EB9486]/10 px-3 py-2 text-xs text-[#F5B7AD]">
                      {checkoutError}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-4 border-t border-[#7E7F9A]/30 pt-4">
                    <div>
                      <p className="text-[11px] text-[#B5B6CA]">
                        All-inclusive total
                      </p>
                      <p className="font-mono text-2xl font-bold text-[#F9F8F8] tabular-nums">
                        {formatINR(totalPrice)}
                      </p>
                    </div>
                    <Button
                      className="h-11 rounded-xl bg-[#EB9486] px-6 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B]"
                      type="submit"
                    >
                      Lock Booking Slot
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
