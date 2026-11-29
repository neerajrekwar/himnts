"use client";

import { useMemo, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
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
        message: "ENTER 6-DIGIT PINCODE TO VERIFY SAME-DAY SLOTS",
      };
    }
    if (cleaned.length < 6) {
      return {
        valid: false,
        state: "incomplete" as const,
        message: `ENTER ${6 - cleaned.length} MORE DIGIT${6 - cleaned.length === 1 ? "" : "S"} FOR AVAILABILITY`,
      };
    }
    const isMetroExpress = /^(11|12|20|40|56|50|60)/.test(cleaned);
    if (isMetroExpress) {
      return {
        valid: true,
        state: "available" as const,
        message: "SAME-DAY 90-MIN EXPRESS AVAILABLE",
      };
    }
    return {
      valid: true,
      state: "nextday" as const,
      message: "NEXT-DAY SCHEDULED DISPATCH AVAILABLE",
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
      setCheckoutError(
        "Please enter a valid 10-digit WhatsApp or phone number."
      );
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
      <div className="min-h-screen bg-[#F9F9F8] text-[#111111] selection:bg-[#FF4D00] selection:text-white pb-16 lg:pb-0">
        {/* Swiss Structural 4-Cell Grid Header */}
        <header className="sticky top-0 z-40 w-full bg-[#F9F9F8] border-b border-[#111111]">
          <div className="flex items-stretch justify-between divide-x divide-[#111111]">
            {/* Cell 1: Brand Emblem & Wordmark */}
            <Link
              className="flex items-center gap-3 px-4 sm:px-6 py-3.5 shrink-0 hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center bg-[#111111] text-white"
              >
                <span className="h-2.5 w-2.5 bg-[#FF4D00]" />
              </span>
              <span className="font-sans text-sm sm:text-base font-black tracking-tight uppercase text-[#111111]">
                HIMNTS // DECOR
              </span>
            </Link>

            {/* Cell 2: Numbered Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden xl:flex flex-1 items-stretch divide-x divide-[#111111]"
            >
              {[
                { label: "01. CATALOG", href: "/#catalog" },
                { label: "02. PRICING", href: "/pricing" },
                { label: "03. OFFERS", href: "/offers" },
                { label: "04. POLICIES", href: "/policies" },
              ].map((item) => (
                <Link
                  key={item.label}
                  className="flex items-center px-5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href={item.href}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Cell 3: Service City Selector */}
            <label className="hidden sm:flex items-center gap-2 px-4 bg-white font-mono text-xs font-bold uppercase tracking-wider text-[#111111] shrink-0">
              <MapPin className="h-3.5 w-3.5 text-[#FF4D00] shrink-0" />
              <span className="sr-only">Service City</span>
              <select
                aria-label="Select city"
                className="bg-transparent font-mono text-xs font-bold uppercase text-[#111111] focus:outline-none cursor-pointer"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
              >
                {CITIES.map((city) => (
                  <option key={city} className="bg-white text-[#111111]" value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>

            {/* Cell 4: Primary WhatsApp Dispatch Action */}
            <a
              className="flex items-center gap-2 bg-[#FF4D00] px-4 sm:px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href={whatsappUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">WHATSAPP DESK →</span>
              <span className="sm:hidden">WHATSAPP →</span>
            </a>
          </div>
        </header>

        {/* Bordered Breadcrumb Bar */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-[#111111] bg-white px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-600"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              className="hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/"
            >
              HOME
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <Link
              className="hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
              href="/#catalog"
            >
              {pkg.breadcrumbCategory}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
            <span
              aria-current="page"
              className="font-bold text-[#111111] truncate max-w-[240px] sm:max-w-none"
            >
              {pkg.title}
            </span>
          </div>
          <span className="hidden md:inline-flex items-center gap-1.5 text-[#111111] font-bold">
            <span className="h-2 w-2 bg-[#FF4D00] inline-block" />
            SPEC SHEET // {pkg.setupInfo.setupTime} SETUP
          </span>
        </nav>

        <main>
          {/* Desktop Asymmetric 12-Column Split (7 cols Left / 5 cols Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
            {/* LEFT COLUMN (7 cols — Architectural Gallery & Technical Tabs) */}
            <div className="lg:col-span-7 lg:border-r border-[#111111] bg-[#F9F9F8]">
              {/* Primary 4:3 Image Frame */}
              <section aria-label="Package photo gallery">
                <div className="group relative aspect-[4/3] w-full overflow-hidden border-b border-[#111111] bg-white">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeImage.id}
                      animate={{ opacity: 1 }}
                      className="relative h-full w-full"
                      exit={{ opacity: 0 }}
                      initial={{ opacity: 0.4 }}
                      transition={{ duration: 0.18 }}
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

                  {/* Top-Left Spec Tag */}
                  <div className="absolute left-0 top-0 z-10 bg-[#111111] text-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider">
                    FRAME 0{activeImageIdx + 1} / 0{pkg.gallery.length}
                  </div>

                  {/* Top-Right Quick Actions: Wishlist + Zoom */}
                  <div className="absolute right-0 top-0 z-10 flex border-l border-b border-[#111111] divide-x divide-[#111111] bg-white">
                    <button
                      aria-label={
                        isWishlisted
                          ? `Remove ${pkg.title} from saved setups`
                          : `Save ${pkg.title}`
                      }
                      aria-pressed={isWishlisted}
                      className="inline-flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                      type="button"
                      onClick={() => setIsWishlisted((prev) => !prev)}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isWishlisted ? "fill-[#FF4D00] text-[#FF4D00]" : ""
                        }`}
                      />
                    </button>
                    <button
                      aria-label="Inspect photo in full screen"
                      className="inline-flex h-10 w-10 items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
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
                    className="absolute left-0 top-1/2 z-10 -translate-y-1/2 inline-flex h-11 w-10 items-center justify-center border-y border-r border-[#111111] bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    type="button"
                    onClick={handlePrevImage}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    aria-label="Next setup photo"
                    className="absolute right-0 top-1/2 z-10 -translate-y-1/2 inline-flex h-11 w-10 items-center justify-center border-y border-l border-[#111111] bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    type="button"
                    onClick={handleNextImage}
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>

                  {/* Bottom Solid Caption Strip */}
                  <div className="absolute bottom-0 left-0 right-0 z-10 border-t border-[#111111] bg-[#111111]/92 px-4 py-2.5 flex items-center justify-between gap-4">
                    <p className="font-mono text-xs uppercase tracking-wider text-white truncate">
                      {activeImage.caption}
                    </p>
                    <span className="font-mono text-[11px] font-bold uppercase text-[#FF4D00] shrink-0">
                      VERIFIED PHOTO
                    </span>
                  </div>
                </div>

                {/* Bordered 4-Column Thumbnail Switcher Strip */}
                <div className="grid grid-cols-4 divide-x divide-[#111111] border-b border-[#111111] bg-white">
                  {pkg.gallery.map((thumb, index) => {
                    const isActive = index === activeImageIdx;
                    return (
                      <button
                        key={thumb.id}
                        aria-label={`View photo ${index + 1}: ${thumb.caption}`}
                        aria-pressed={isActive}
                        className={`relative aspect-[4/3] overflow-hidden transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                          isActive
                            ? "opacity-100 ring-inset ring-2 ring-[#FF4D00]"
                            : "opacity-55 hover:opacity-100"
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
                        {isActive && (
                          <span className="absolute bottom-0 inset-x-0 h-1 bg-[#FF4D00]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Tabbed Specification Panel (role="tablist") */}
              <section
                aria-label="Package specifications and customer photos"
                className="bg-white"
              >
                {/* Bordered Tab Bar */}
                <div
                  aria-label="Package details tabs"
                  className="flex items-stretch border-b border-[#111111] divide-x divide-[#111111] overflow-x-auto bg-[#F9F9F8]"
                  role="tablist"
                >
                  {(
                    [
                      { id: "included", label: "01. WHAT'S INCLUDED" },
                      { id: "setup", label: "02. SETUP & VENUE SPEC" },
                      { id: "photos", label: "03. REAL HOME PHOTOS" },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        aria-controls={`panel-${tab.id}`}
                        aria-selected={selected}
                        className={`flex-1 min-w-max px-5 py-4 font-mono text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                          selected
                            ? "bg-[#111111] text-white"
                            : "text-[#111111] hover:bg-white"
                        }`}
                        id={`tab-${tab.id}`}
                        role="tab"
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Panels */}
                <div className="p-6 sm:p-8">
                  {/* Tab 1: What's Included */}
                  {activeTab === "included" && (
                    <div
                      aria-labelledby="tab-included"
                      id="panel-included"
                      role="tabpanel"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-[#111111]">
                        <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#111111]">
                          DELIVERED &amp; STYLED ON-SITE
                        </h2>
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF4D00]">
                          ZERO HIDDEN LABOUR FEES
                        </span>
                      </div>

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                        {pkg.whatsIncluded.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2.5 text-sm leading-relaxed text-[#111111]"
                          >
                            <CheckCircle2 className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111] bg-[#F9F9F8] font-mono text-[11px] uppercase">
                        <div className="p-3.5 flex items-center gap-2 font-bold text-[#111111]">
                          <ShieldCheck className="h-4 w-4 text-[#FF4D00] shrink-0" />
                          <span>ON-TIME GUARANTEE</span>
                        </div>
                        <div className="p-3.5 text-zinc-700">
                          BALLOONS STAY WITH YOU
                        </div>
                        <div className="p-3.5 text-zinc-700">
                          NEXT-DAY PROP PICKUP
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Setup & Venue Spec */}
                  {activeTab === "setup" && (
                    <div
                      aria-labelledby="tab-setup"
                      className="space-y-6"
                      id="panel-setup"
                      role="tabpanel"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111] bg-[#F9F9F8]">
                        <div className="p-4">
                          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                            <Clock className="h-3.5 w-3.5 text-[#FF4D00]" />
                            <span>SETUP TIME</span>
                          </div>
                          <p className="mt-2 font-mono text-lg font-bold text-[#111111] tabular-nums">
                            {pkg.setupInfo.setupTime}
                          </p>
                        </div>

                        <div className="p-4">
                          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                            <Maximize2 className="h-3.5 w-3.5 text-[#FF4D00]" />
                            <span>SPACE REQUIRED</span>
                          </div>
                          <p className="mt-2 font-mono text-lg font-bold text-[#111111] tabular-nums">
                            {pkg.setupInfo.spaceRequired}
                          </p>
                        </div>

                        <div className="p-4">
                          <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase text-zinc-500">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                            <span>WALL SAFETY</span>
                          </div>
                          <p className="mt-2 font-mono text-sm font-bold uppercase text-[#111111]">
                            ZERO-RESIDUE TAPE
                          </p>
                        </div>
                      </div>

                      <div className="divide-y divide-[#111111] border border-[#111111] text-sm">
                        <div className="p-4 flex items-start gap-3">
                          <ShieldCheck className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
                          <div>
                            <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                              WALL-SAFE ADHESIVE GUARANTEE
                            </p>
                            <p className="mt-1 text-zinc-700 leading-relaxed">
                              {pkg.setupInfo.wallSafety}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 flex items-start gap-3">
                          <Plug className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
                          <div>
                            <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                              POWER &amp; OUTLET REQUIREMENT
                            </p>
                            <p className="mt-1 text-zinc-700 leading-relaxed">
                              {pkg.setupInfo.powerRequired}
                            </p>
                          </div>
                        </div>

                        <div className="p-4 flex items-start gap-3">
                          <RotateCcw className="h-4 w-4 text-[#FF4D00] shrink-0 mt-1" />
                          <div>
                            <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                              RENTED PROP DISMANTLE
                            </p>
                            <p className="mt-1 text-zinc-700 leading-relaxed">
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
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-[#111111]">
                        <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#111111]">
                          UNEDITED REAL HOME INSTALLATIONS
                        </h2>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-zinc-600">
                          <Camera className="h-3.5 w-3.5 text-[#FF4D00]" />
                          VERIFIED CUSTOMER SUBMISSIONS
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                        {pkg.customerPhotos.map((photo) => (
                          <button
                            key={photo.id}
                            className="group flex flex-col bg-white text-left hover:bg-[#F9F9F8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                            type="button"
                            onClick={() =>
                              setLightboxMedia({
                                src: photo.src,
                                alt: photo.alt,
                                caption: `${photo.customerName} · ${photo.location} (${photo.celebration})`,
                              })
                            }
                          >
                            <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#111111]">
                              <Image
                                alt={photo.alt}
                                className="object-cover transition-transform duration-300 group-hover:scale-105"
                                fill
                                referrerPolicy="no-referrer"
                                src={photo.src}
                              />
                              <span className="absolute bottom-0 left-0 bg-[#111111] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-white truncate max-w-full">
                                {photo.celebration}
                              </span>
                            </div>
                            <div className="p-3.5">
                              <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                                {photo.customerName}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] uppercase text-zinc-500">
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

            {/* RIGHT COLUMN (5 cols — Sticky Transactional Customizer Matrix) */}
            <aside className="lg:col-span-5 bg-white border-t lg:border-t-0 border-[#111111]">
              <div className="lg:sticky lg:top-[53px]">
                {/* Matrix Header Strip */}
                <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                  <span>SETUP CONFIGURATOR // SLOT LOCK</span>
                  <span className="inline-flex items-center gap-1 text-[#FF4D00]">
                    <Star className="h-3.5 w-3.5 fill-[#FF4D00] text-[#FF4D00]" />
                    {pkg.rating} ({pkg.verifiedSetups})
                  </span>
                </div>

                {/* Package Title & Dynamic Price Block */}
                <div className="border-b border-[#111111] p-6 space-y-3">
                  <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight leading-[1.05] text-[#111111]">
                    {pkg.title}
                  </h1>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {pkg.shortDescription}
                  </p>

                  <div className="flex flex-wrap items-baseline gap-3 pt-1 font-mono tabular-nums">
                    <span className="text-3xl font-bold text-[#111111]">
                      {formatINR(totalPrice)}
                    </span>
                    <del className="text-sm text-zinc-400">
                      {formatINR(pkg.mrp + addonsTotal)}
                    </del>
                    <span className="bg-[#FF4D00] text-white px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                      {discountPct}% OFF
                    </span>
                  </div>

                  {addonsTotal > 0 && (
                    <p className="font-mono text-xs uppercase text-zinc-600 tabular-nums">
                      BASE {formatINR(pkg.price)} +{" "}
                      <span className="font-bold text-[#FF4D00]">
                        {selectedAddonObjects.length} ADD-ON
                        {selectedAddonObjects.length > 1 ? "S" : ""} (
                        {formatINR(addonsTotal)})
                      </span>
                    </p>
                  )}
                </div>

                {/* STEP 1: Pincode, Date & Time Slot Grid */}
                <div className="divide-y divide-[#111111] border-b border-[#111111]">
                  {/* Pincode Row */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-wider">
                      <label className="text-[#111111]" htmlFor="pdp-pincode">
                        01. DELIVERY PINCODE
                      </label>
                      <span className="text-zinc-500">{selectedCity}</span>
                    </div>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF4D00]" />
                      <input
                        className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm font-bold text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                        id="pdp-pincode"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="ENTER 6-DIGIT PINCODE (E.G. 110075)"
                        type="text"
                        value={pincode}
                        onChange={(e) =>
                          setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                        }
                      />
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase">
                      {pincodeStatus.state === "available" ||
                      pincodeStatus.state === "nextday" ? (
                        <span className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F9F9F8] px-2.5 py-1 font-bold text-[#111111]">
                          <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                          <span>{pincodeStatus.message}</span>
                        </span>
                      ) : (
                        <span className="text-zinc-500">
                          {pincodeStatus.message}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Date Row */}
                  <div className="p-5 space-y-2">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
                      htmlFor="pdp-event-date"
                    >
                      02. CELEBRATION DATE
                    </label>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF4D00]" />
                      <input
                        className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="pdp-event-date"
                        min={getTodayDateString()}
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Arrival Slot Matrix */}
                  <div className="p-5 space-y-2.5">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                      03. 2-HOUR DECORATOR ARRIVAL SLOT
                    </p>
                    <div className="grid grid-cols-2 border border-[#111111]">
                      {CUSTOMIZER_TIME_SLOTS.map((slot, i) => {
                        const isSelected = selectedSlot === slot;
                        return (
                          <button
                            key={slot}
                            aria-pressed={isSelected}
                            className={`h-11 px-3 font-mono text-xs font-bold uppercase transition-colors whitespace-nowrap cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                              i % 2 === 0 ? "border-r border-[#111111]" : ""
                            } ${i < 2 ? "border-b border-[#111111]" : ""} ${
                              isSelected
                                ? "bg-[#111111] text-white"
                                : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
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
                <div className="border-b border-[#111111]">
                  <button
                    aria-expanded={addonsOpen}
                    className="flex w-full items-center justify-between gap-3 bg-[#F9F9F8] px-5 py-4 text-left hover:bg-zinc-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    type="button"
                    onClick={() => setAddonsOpen((open) => !open)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="h-4 w-4 text-[#FF4D00] shrink-0" />
                      <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111] truncate">
                        04. PERSONALIZE WITH ADD-ONS
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold uppercase text-[#FF4D00] tabular-nums">
                        {selectedAddonObjects.length > 0
                          ? `+${formatINR(addonsTotal)}`
                          : "OPTIONAL"}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#111111] transition-transform duration-200 ${
                          addonsOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {addonsOpen && (
                    <div className="divide-y divide-[#111111] border-t border-[#111111]">
                      {CUSTOMIZER_ADDONS.map((addon) => {
                        const checked = selectedAddons.includes(addon.id);
                        return (
                          <div
                            key={addon.id}
                            className={`p-4 transition-colors ${
                              checked ? "bg-[#F9F9F8]" : "bg-white"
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
                                className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center border border-[#111111] transition-colors ${
                                  checked
                                    ? "bg-[#FF4D00] border-[#FF4D00] text-white"
                                    : "bg-white"
                                }`}
                              >
                                {checked && (
                                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                                )}
                              </span>

                              <div className="relative h-12 w-14 shrink-0 overflow-hidden border border-[#111111] bg-[#F9F9F8]">
                                <Image
                                  alt={addon.imageAlt}
                                  className="object-cover"
                                  fill
                                  referrerPolicy="no-referrer"
                                  src={addon.image}
                                />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="text-xs sm:text-sm font-bold uppercase tracking-tight text-[#111111] leading-snug">
                                    {addon.title}
                                  </span>
                                  <span className="font-mono text-xs sm:text-sm font-bold text-[#FF4D00] tabular-nums shrink-0">
                                    +{formatINR(addon.price)}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-xs text-zinc-600 leading-snug">
                                  {addon.subtitle}
                                </p>
                              </div>
                            </label>

                            {/* Dynamic Input for Foil Age Number Balloons */}
                            {checked && addon.inputType === "digits" && (
                              <div className="mt-3 pl-8 flex items-center gap-3">
                                <label
                                  className="font-mono text-[11px] font-bold uppercase text-[#111111] whitespace-nowrap"
                                  htmlFor="addon-foil-digits"
                                >
                                  {addon.inputLabel}:
                                </label>
                                <input
                                  className="h-9 w-24 border border-[#111111] bg-white px-3 font-mono text-sm font-bold text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                                <span className="font-mono text-[10px] uppercase text-zinc-500">
                                  1–2 DIGITS
                                </span>
                              </div>
                            )}

                            {/* Dynamic Input for Custom Name Neon / Acrylic Board */}
                            {checked && addon.inputType === "text" && (
                              <div className="mt-3 pl-8">
                                <label
                                  className="block font-mono text-[11px] font-bold uppercase text-[#111111] mb-1"
                                  htmlFor="addon-custom-name"
                                >
                                  {addon.inputLabel}
                                </label>
                                <input
                                  className="h-9 w-full border border-[#111111] bg-white px-3 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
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

                {/* Dual Full-Bleed Conversion CTAs */}
                <div className="divide-y divide-[#111111]">
                  <button
                    className="flex h-14 w-full items-center justify-between bg-[#FF4D00] px-6 font-mono text-sm font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    type="button"
                    onClick={handleProceedToBook}
                  >
                    <span>PROCEED TO BOOK ({formatINR(totalPrice)})</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <a
                    className="flex h-12 w-full items-center justify-between bg-white px-6 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    href={whatsappUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#FF4D00]" />
                      CUSTOMIZE ON WHATSAPP
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>

                {/* Reassurance Footer Row */}
                <div className="border-t border-[#111111] bg-[#F9F9F8] px-6 py-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-600">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#111111]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                    FREE RESCHEDULE 6 HRS PRIOR
                  </span>
                  <span>PAY ONLINE OR AFTER SETUP</span>
                </div>
              </div>
            </aside>
          </div>

          {/* BOTTOM SECTION 1: "Customers Also Loved" 4-Column Bordered Matrix */}
          <section className="border-b border-[#111111]">
            <div className="border-b border-[#111111] bg-[#111111] text-white px-6 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
                  [SYS.ALT]
                </span>
                <h2 className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider">
                  CUSTOMERS ALSO LOVED // SAME-DAY READY
                </h2>
              </div>
              <Link
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:text-[#FF4D00] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="/#catalog"
              >
                <span>BROWSE ALL SETUPS</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
              {similarPackages.map((item) => {
                const itemDiscount = Math.round(
                  ((item.mrp - item.price) / item.mrp) * 100
                );
                return (
                  <Link
                    key={item.id}
                    className="group flex flex-col justify-between bg-white hover:bg-[#F9F9F8] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                    href={`/packages/${item.id}`}
                  >
                    <div>
                      <div className="border-b border-[#111111] px-4 py-2 flex items-center justify-between font-mono text-[11px] uppercase">
                        <span className="text-zinc-600">{item.duration}</span>
                        <span className="font-bold text-[#FF4D00]">
                          {itemDiscount}% OFF
                        </span>
                      </div>

                      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#111111] bg-[#F9F9F8]">
                        <Image
                          alt={item.imageAlt}
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          fill
                          referrerPolicy="no-referrer"
                          src={item.image}
                        />
                        <span className="absolute bottom-0 left-0 bg-[#111111] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-white">
                          {item.occasion}
                        </span>
                      </div>

                      <div className="p-4">
                        <h3 className="text-base font-black uppercase tracking-tight text-[#111111] group-hover:text-[#FF4D00] transition-colors">
                          {item.title}
                        </h3>
                      </div>
                    </div>

                    <div className="border-t border-[#111111] grid grid-cols-2 divide-x divide-[#111111]">
                      <div className="px-4 py-3 flex items-baseline gap-1.5 font-mono tabular-nums">
                        <span className="text-sm font-bold text-[#111111]">
                          {formatINR(item.price)}
                        </span>
                        <del className="text-[11px] text-zinc-400">
                          {formatINR(item.mrp)}
                        </del>
                      </div>
                      <div className="flex items-center justify-center bg-[#F9F9F8] group-hover:bg-[#FF4D00] group-hover:text-white font-mono text-[11px] font-bold uppercase transition-colors">
                        CONFIGURE +
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* BOTTOM SECTION 2: Architectural FAQ Accordion */}
          <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
            <div className="lg:col-span-4 p-6 sm:p-8 lg:border-r border-[#111111] bg-[#F9F9F8] space-y-4">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                [SYS.FAQ // BEFORE YOU BOOK]
              </p>
              <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-[#111111]">
                FREQUENTLY ASKED QUESTIONS
              </h2>
              <p className="text-sm text-zinc-700 leading-relaxed">
                Clear specifications on wall protection, decorator arrival
                windows, and zero-penalty rescheduling.
              </p>
              <a
                className="inline-flex items-center gap-2 border border-[#111111] bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href="tel:+919810000000"
              >
                <Phone className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span className="tabular-nums">+91 98100 00000</span>
              </a>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#111111] bg-white border-t lg:border-t-0 border-[#111111]">
              {PACKAGE_FAQS.map((faq, idx) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-[#F9F9F8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                      type="button"
                      onClick={() =>
                        setOpenFaqId((prev) => (prev === faq.id ? "" : faq.id))
                      }
                    >
                      <span className="flex items-center gap-3 text-sm font-bold uppercase tracking-tight text-[#111111]">
                        <span className="font-mono text-xs text-[#FF4D00]">
                          0{idx + 1}.
                        </span>
                        <span>{faq.question}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-[#111111] shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#FF4D00]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#D4D4D8] bg-[#F9F9F8] px-6 py-4 text-sm leading-relaxed text-zinc-700">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Mobile Sticky Bottom Action Bar (Strict Zero Radius) */}
        <div className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-2 border-t-2 border-[#111111] bg-white lg:hidden">
          <div className="px-4 py-2.5 flex flex-col justify-center border-r border-[#111111]">
            <p className="font-mono text-[10px] uppercase text-zinc-500 truncate">
              {selectedSlot}
            </p>
            <p className="font-mono text-base font-bold text-[#111111] tabular-nums">
              {formatINR(totalPrice)}
            </p>
          </div>
          <button
            className="bg-[#FF4D00] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer"
            type="button"
            onClick={handleProceedToBook}
          >
            BOOK SLOT →
          </button>
        </div>

        {/* Fullscreen Image Lightbox Modal (Zero Radius) */}
        {lightboxMedia && (
          <div
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
            role="dialog"
            onClick={() => setLightboxMedia(null)}
          >
            <div
              className="relative w-full max-w-4xl border-2 border-[#111111] bg-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] px-4 py-2.5 text-white">
                <span className="font-mono text-xs font-bold uppercase tracking-wider truncate pr-4">
                  {lightboxMedia.caption}
                </span>
                <button
                  aria-label="Close image preview"
                  className="inline-flex h-8 w-8 items-center justify-center border border-zinc-700 text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => setLightboxMedia(null)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative aspect-[4/3] w-full bg-[#111111]">
                <Image
                  alt={lightboxMedia.alt}
                  className="object-contain"
                  fill
                  referrerPolicy="no-referrer"
                  src={lightboxMedia.src}
                />
              </div>
            </div>
          </div>
        )}

        {/* Instant Booking Checkout Modal (Strict Zero Radius Swiss Grid) */}
        {checkoutOpen && (
          <div
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
            role="dialog"
          >
            <div className="relative my-auto w-full max-w-lg border-2 border-[#111111] bg-white text-[#111111]">
              <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF4D00]">
                    {selectedCity} {"//"} PINCODE {pincode || "TBD"}
                  </p>
                  <h2 className="mt-0.5 text-lg font-black uppercase tracking-tight">
                    {confirmedBooking
                      ? "DECORATOR SLOT LOCKED"
                      : "CONFIRM CELEBRATION SLOT"}
                  </h2>
                </div>
                <button
                  aria-label="Close booking dialog"
                  className="inline-flex h-9 w-9 items-center justify-center border border-zinc-700 text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {confirmedBooking ? (
                <div className="p-6 space-y-5">
                  <div className="flex items-start gap-3 border border-[#111111] bg-[#F9F9F8] p-4">
                    <CheckCircle2 className="h-5 w-5 text-[#FF4D00] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                        BOOKING CONFIRMED FOR {confirmedBooking.customerName}
                      </p>
                      <p className="mt-1 text-xs text-zinc-700">
                        Reference ID:{" "}
                        <span className="font-mono font-bold text-[#FF4D00]">
                          {confirmedBooking.orderId}
                        </span>{" "}
                        — Our stylist will message you on WhatsApp 45 mins
                        before arrival.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#111111] border border-[#111111] bg-white font-mono text-xs">
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <span className="text-zinc-500 uppercase">SETUP</span>
                      <span className="font-bold text-right uppercase">
                        {pkg.title}
                      </span>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <span className="text-zinc-500 uppercase">DATE &amp; SLOT</span>
                      <span className="font-bold tabular-nums text-right uppercase">
                        {formatReadableDate(eventDate)} · {selectedSlot}
                      </span>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <span className="text-zinc-500 uppercase">VENUE</span>
                      <span className="font-bold text-right">
                        {confirmedBooking.address} ({pincode})
                      </span>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-4 bg-[#F9F9F8]">
                      <span className="font-bold uppercase">TOTAL PAYABLE</span>
                      <span className="text-base font-bold text-[#FF4D00] tabular-nums">
                        {formatINR(confirmedBooking.total)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 border border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                    <a
                      className="flex h-12 items-center justify-center gap-2 bg-white font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                      href={whatsappUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <MessageCircle className="h-4 w-4 text-[#FF4D00]" />
                      <span>WHATSAPP DETAILS</span>
                    </a>
                    <button
                      className="h-12 bg-[#FF4D00] font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] transition-colors cursor-pointer"
                      type="button"
                      onClick={() => setCheckoutOpen(false)}
                    >
                      DONE
                    </button>
                  </div>
                </div>
              ) : (
                <form className="p-6 space-y-4" onSubmit={handleConfirmBooking}>
                  {/* Customized Order Summary */}
                  <div className="border border-[#111111] bg-[#F9F9F8] p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-bold uppercase text-sm text-[#111111]">
                        {pkg.title}
                      </span>
                      <span className="font-mono font-bold text-[#111111] tabular-nums">
                        {formatINR(pkg.price)}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] uppercase text-zinc-600 tabular-nums">
                      {formatReadableDate(eventDate)} · {selectedSlot} · PINCODE{" "}
                      {pincode || "PENDING"}
                    </p>
                    {selectedAddonObjects.length > 0 && (
                      <div className="border-t border-[#111111] pt-2 space-y-1 font-mono">
                        {selectedAddonObjects.map((addon) => (
                          <div
                            key={addon.id}
                            className="flex items-center justify-between text-[#111111]"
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
                            <span className="font-bold text-[#FF4D00] tabular-nums">
                              +{formatINR(addon.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <label className="block">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                        YOUR FULL NAME *
                      </span>
                      <input
                        className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                        placeholder="e.g., Ananya Verma"
                        required
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                      />
                    </label>

                    <label className="block">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                        WHATSAPP / MOBILE NUMBER *
                      </span>
                      <input
                        className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 font-mono text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none tabular-nums"
                        placeholder="+91 98100 12345"
                        required
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                      />
                    </label>

                    <label className="block">
                      <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                        COMPLETE HOME / VENUE ADDRESS *
                      </span>
                      <input
                        className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                        placeholder="Flat 402, Lotus Apartments, Dwarka Sector 12"
                        required
                        type="text"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                      />
                    </label>
                  </div>

                  {checkoutError && (
                    <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3 py-2 font-mono text-xs font-bold text-[#FF4D00]">
                      {checkoutError}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-4 border-t border-[#111111] pt-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-zinc-500">
                        ALL-INCLUSIVE TOTAL
                      </p>
                      <p className="font-mono text-2xl font-bold text-[#111111] tabular-nums">
                        {formatINR(totalPrice)}
                      </p>
                    </div>
                    <button
                      className="h-12 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                      type="submit"
                    >
                      LOCK BOOKING SLOT →
                    </button>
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
