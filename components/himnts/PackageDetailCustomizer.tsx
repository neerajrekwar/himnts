"use client";

import { useMemo, useState } from "react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { MotionConfig, AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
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
  LocateFixed,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Plug,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";
import {
  EMERGENCY_BOOKING_FEE,
  EMERGENCY_TIME_PRESETS,
  getAvailableSlotsForDate,
  getDefaultScheduledDate,
  getIstDateString,
  getMinBookingDate,
  validateBookingSchedule,
} from "@/lib/booking-slots";
import type { RazorpayPaymentMode } from "@/lib/razorpay";
import { runRazorpayBookingCheckout } from "@/lib/razorpay-client";
import { usePincodeCheck } from "@/lib/use-pincode-check";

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
  src: StaticImageData | string;
  alt: string;
  caption: string;
}

interface ConfirmedSummary {
  orderId: string;
  customerName: string;
  phone: string;
  address: string;
  mapsUrl?: string;
  total: number;
  paidAmount?: number;
  razorpayPaymentId?: string;
}

type CouponCheckState =
  | { state: "idle" }
  | { state: "checking" }
  | {
      state: "valid";
      code: string;
      discountAmount: number;
      description: string;
      message: string;
    }
  | {
      state: "invalid";
      code: string;
      message: string;
    };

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

export function PackageDetailCustomizer({
  pkg,
  similarPackages,
}: PackageDetailCustomizerProps) {
  const { authLoading, isAuthenticated, user } = useRoleAuth();
  const accountHref = getUserPortalPath(user);
  const shortFirstName = user?.name?.trim().split(/\s+/)[0] || "ACCOUNT";

  const [selectedCity, setSelectedCity] = useState<string>(CITIES[0]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<InfoTab>("included");
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Step 1: Pincode, Date & Time Slot
  const {
    pincode,
    setPincode,
    verifyPincode,
    detectLocation,
    detectingLocation,
    locationError,
    detectedDetails,
    status: pincodeStatus,
  } = usePincodeCheck("");
  const [eventDate, setEventDate] = useState<string>(() =>
    getDefaultScheduledDate()
  );
  const [selectedSlot, setSelectedSlot] = useState<string>(
    CUSTOMIZER_TIME_SLOTS[0]
  );
  const [isEmergency, setIsEmergency] = useState(false);
  const [customEmergencyTime, setCustomEmergencyTime] = useState<string>(
    EMERGENCY_TIME_PRESETS[0]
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
  const [customerName, setCustomerName] = useState(() => user?.name || "");
  const [customerPhone, setCustomerPhone] = useState(() => user?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(() => user?.email || "");
  const [houseFlat, setHouseFlat] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [localityArea, setLocalityArea] = useState("");
  const [landmark, setLandmark] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressState, setAddressState] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponStatus, setCouponStatus] = useState<CouponCheckState>({
    state: "idle",
  });
  const [paymentMode, setPaymentMode] =
    useState<RazorpayPaymentMode>("advance");
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmedBooking, setConfirmedBooking] =
    useState<ConfirmedSummary | null>(null);

  const activeImage = pkg.gallery[activeImageIdx] ?? pkg.gallery[0];
  const discountPct = Math.round(((pkg.mrp - pkg.price) / pkg.mrp) * 100);

  const [pdpBookingNotice, setPdpBookingNotice] = useState("");

  const selectedAddonObjects = useMemo(
    () => CUSTOMIZER_ADDONS.filter((a) => selectedAddons.includes(a.id)),
    [selectedAddons]
  );

  const addonsTotal = useMemo(
    () => selectedAddonObjects.reduce((sum, item) => sum + item.price, 0),
    [selectedAddonObjects]
  );

  const availableSlots = getAvailableSlotsForDate(
    CUSTOMIZER_TIME_SLOTS,
    eventDate
  );
  const activeSlot = availableSlots.includes(selectedSlot)
    ? selectedSlot
    : (availableSlots[0] ?? "");
  const minBookingDate = getMinBookingDate(CUSTOMIZER_TIME_SLOTS, isEmergency);
  const effectiveSlotDisplay = isEmergency
    ? `EMERGENCY: ${customEmergencyTime.trim() || EMERGENCY_TIME_PRESETS[0]}`
    : activeSlot || "UNAVAILABLE";

  const emergencyFee = isEmergency ? EMERGENCY_BOOKING_FEE : 0;
  const deliveryFee = pincodeStatus.deliveryFee;
  const subtotalBeforeCoupon =
    pkg.price + addonsTotal + emergencyFee + deliveryFee;
  const couponDiscount =
    paymentMode === "full" &&
    couponStatus.state === "valid" &&
    couponStatus.code === couponCode.trim().toUpperCase()
      ? Math.min(Math.max(0, subtotalBeforeCoupon - 1), couponStatus.discountAmount)
      : 0;
  const totalPrice = Math.max(1, subtotalBeforeCoupon - couponDiscount);
  const payableNow =
    paymentMode === "advance" ? Math.min(499, totalPrice) : totalPrice;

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

  const composedNavigationAddress = [
    houseFlat.trim(),
    streetAddress.trim(),
    localityArea.trim(),
    landmark.trim() ? `Near ${landmark.trim()}` : "",
    addressCity.trim(),
    addressState.trim(),
  ]
    .filter(Boolean)
    .join(", ");

  const mapsDestinationQuery =
    detectedDetails?.lat != null && detectedDetails?.lon != null
      ? `${detectedDetails.lat},${detectedDetails.lon}`
      : [
          streetAddress.trim(),
          localityArea.trim(),
          landmark.trim(),
          addressCity.trim(),
          pincode.trim(),
        ]
          .filter(Boolean)
          .join(", ");

  const navigationMapsUrl = mapsDestinationQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsDestinationQuery)}`
    : "";

  const whatsappUrl = (() => {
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
      `Time Slot: ${effectiveSlotDisplay}`,
      `Pincode: ${pincode || "Not entered"} (${addressCity || selectedCity})`,
      composedNavigationAddress ? `Venue Address: ${composedNavigationAddress}` : "",
      accessNotes.trim() ? `Gate / Access Notes: ${accessNotes.trim()}` : "",
      navigationMapsUrl ? `Maps Pin: ${navigationMapsUrl}` : "",
      isEmergency
        ? `Emergency Priority Service: +${formatINR(EMERGENCY_BOOKING_FEE)}`
        : "",
      addonLines.length > 0
        ? `Selected Add-Ons:\n${addonLines.join("\n")}`
        : "Selected Add-Ons: None",
      `Estimated Total: ${formatINR(totalPrice)}`,
    ].filter(Boolean);

    return `https://wa.me/919810000000?text=${encodeURIComponent(lines.join("\n"))}`;
  })();

  const handleProceedToBook = () => {
    if (pincodeStatus.state !== "available") {
      setPdpBookingNotice(
        pincodeStatus.state === "checking"
          ? "VERIFYING SERVICE AVAILABILITY FOR YOUR PINCODE..."
          : pincodeStatus.message
      );
      document
        .getElementById("pdp-pincode")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("pdp-pincode")?.focus();
      return;
    }
    setPdpBookingNotice("");
    setCouponCode("");
    setCouponStatus({ state: "idle" });
    if (user) {
      setCustomerName((prev) => prev || user.name || "");
      setCustomerPhone((prev) => prev || user.phone || "");
      setCustomerEmail((prev) => prev || user.email || "");
    }
    if (detectedDetails) {
      if (detectedDetails.street) {
        setStreetAddress((prev) => prev || detectedDetails.street);
      }
      if (detectedDetails.locality || detectedDetails.area) {
        setLocalityArea(
          (prev) => prev || detectedDetails.locality || detectedDetails.area
        );
      }
      if (detectedDetails.city) {
        setAddressCity((prev) => prev || detectedDetails.city);
      }
      if (detectedDetails.state) {
        setAddressState((prev) => prev || detectedDetails.state);
      }
    }
    if (pincodeStatus.state === "available") {
      setLocalityArea((prev) => prev || pincodeStatus.zoneName);
      setAddressCity((prev) => prev || pincodeStatus.city);
    }
    setConfirmedBooking(null);
    setCheckoutError("");
    setCheckoutOpen(true);
  };

  const resetCoupon = () => {
    setCouponCode("");
    setCouponStatus({ state: "idle" });
    setCheckoutError("");
  };

  const verifyCouponCode = async (
    rawCode = couponCode
  ): Promise<{ valid: boolean; code?: string; message?: string }> => {
    if (paymentMode !== "full") {
      const msg =
        "Coupons apply only on PAY FULL ONLINE (not ₹499 Advance Lock).";
      setCouponStatus({
        state: "invalid",
        code: rawCode.trim().toUpperCase(),
        message: msg,
      });
      return { valid: false, message: msg };
    }
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      setCouponStatus({
        state: "invalid",
        code: "",
        message: "Please enter a coupon code before verifying.",
      });
      return { valid: false, message: "Please enter a coupon code." };
    }

    setCouponStatus({ state: "checking" });
    try {
      const res = await fetch(
        `/api/coupons/check?code=${encodeURIComponent(code)}&packageId=${encodeURIComponent(pkg.id)}&subtotal=${subtotalBeforeCoupon}&paymentMode=${paymentMode}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.valid) {
        const appliedCode = String(data.code || code);
        setCouponCode(appliedCode);
        setCouponStatus({
          state: "valid",
          code: appliedCode,
          discountAmount: Number(data.discountAmount || 0),
          description:
            typeof data.description === "string" ? data.description : "",
          message:
            typeof data.message === "string"
              ? data.message
              : `${appliedCode} APPLIED`,
        });
        return { valid: true, code: appliedCode };
      }

      const msg =
        typeof data.message === "string" && data.message
          ? data.message
          : `Coupon "${code}" is invalid or not eligible.`;
      setCouponStatus({ state: "invalid", code, message: msg });
      return { valid: false, message: msg };
    } catch {
      const msg = "Unable to verify coupon right now. Please try again.";
      setCouponStatus({ state: "invalid", code, message: msg });
      return { valid: false, message: msg };
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || customerName.trim().length < 2) {
      setCheckoutError("Please enter your full name.");
      return;
    }
    if (!/^\+?[\d\s-]{8,15}$/.test(customerPhone.trim())) {
      setCheckoutError(
        "Please enter a valid 10-digit WhatsApp or phone number."
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setCheckoutError("Please enter a valid email address for receipt.");
      return;
    }
    if (pincodeStatus.state !== "available") {
      setCheckoutError(
        pincodeStatus.message ||
          "Please verify an active serviceable 6-digit pincode first."
      );
      return;
    }
    if (!houseFlat.trim() || houseFlat.trim().length < 2) {
      setCheckoutError("Please enter your House / Flat / Floor / Wing No.");
      return;
    }
    if (!streetAddress.trim() || streetAddress.trim().length < 3) {
      setCheckoutError("Please enter your Street / Road / Society / Colony.");
      return;
    }
    if (!localityArea.trim() || localityArea.trim().length < 2) {
      setCheckoutError("Please enter your Area / Sector / Locality.");
      return;
    }
    if (!landmark.trim() || landmark.trim().length < 2) {
      setCheckoutError(
        "Please enter a Nearby Landmark for easy decorator navigation."
      );
      return;
    }

    let verifiedCouponCode: string | undefined;
    const typedCoupon = couponCode.trim().toUpperCase();
    if (paymentMode === "full" && typedCoupon) {
      if (
        couponStatus.state === "valid" &&
        couponStatus.code === typedCoupon
      ) {
        verifiedCouponCode = typedCoupon;
      } else {
        const couponCheck = await verifyCouponCode(typedCoupon);
        if (!couponCheck.valid || !couponCheck.code) {
          setCheckoutError(
            couponCheck.message ||
              "Coupon code is invalid. Please clear or verify a valid coupon."
          );
          return;
        }
        verifiedCouponCode = couponCheck.code;
      }
    }

    const scheduleCheck = validateBookingSchedule({
      slots: CUSTOMIZER_TIME_SLOTS,
      eventDate,
      selectedSlot: activeSlot,
      isEmergency,
      customEmergencyTime,
    });
    if (!scheduleCheck.ok) {
      setCheckoutError(scheduleCheck.error);
      return;
    }

    const customNotes = [
      `[LANDMARK: ${landmark.trim()}]`,
      accessNotes.trim() ? `[ACCESS: ${accessNotes.trim()}]` : "",
      navigationMapsUrl ? `[MAPS: ${navigationMapsUrl}]` : "",
      selectedAddons.includes("foil-age-numbers") && foilDigits.trim()
        ? `Foil Digits: #${foilDigits.trim()}`
        : "",
      selectedAddons.includes("custom-name-neon") && customNameText.trim()
        ? `Custom Neon Text: "${customNameText.trim()}"`
        : "",
    ]
      .filter(Boolean)
      .join(" · ");

    setCheckoutError("");
    setSubmittingPayment(true);
    const result = await runRazorpayBookingCheckout({
      description: `${pkg.title} (${paymentMode === "full" ? "Full Payment" : "₹499 Advance Lock"})`,
      payload: {
        packageId: pkg.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim().toLowerCase(),
        pincode: pincode.trim(),
        area: composedNavigationAddress,
        eventDate,
        timeSlot: activeSlot,
        isEmergency,
        customTime: customEmergencyTime,
        addonIds: selectedAddons,
        couponCode: verifiedCouponCode,
        notes: customNotes || undefined,
        paymentMode,
      },
    });
    setSubmittingPayment(false);

    if (!result.ok) {
      setCheckoutError(result.error);
      return;
    }

    const saved = result.booking;
    setConfirmedBooking({
      orderId: saved.orderId,
      customerName: saved.customerName,
      phone: saved.customerPhone,
      address: saved.area,
      mapsUrl: navigationMapsUrl || undefined,
      total: saved.totalAmount,
      paidAmount: saved.paidAmount,
      razorpayPaymentId: saved.razorpayPaymentId,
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
                { label: "01. CATALOG", href: "/catalog" },
                { label: "02. PRICING", href: "/pricing" },
                { label: "03. OFFERS", href: "/offers" },
                { label: "04. POLICIES", href: "/policies" },
                {
                  label:
                    !authLoading && isAuthenticated && user
                      ? "05. ACCOUNT"
                      : "05. LOGIN",
                  href:
                    !authLoading && isAuthenticated && user
                      ? accountHref
                      : "/login",
                },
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

            {/* Cell 4: Auth + Primary WhatsApp Dispatch Action */}
            <div className="flex items-stretch shrink-0 divide-x divide-[#111111]">
              <Link
                className="inline-flex items-center gap-2 bg-white px-4 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                href={
                  !authLoading && isAuthenticated && user
                    ? accountHref
                    : "/login"
                }
              >
                <User className="h-3.5 w-3.5 text-[#FF4D00] shrink-0" />
                <span>
                  {!authLoading && isAuthenticated && user
                    ? shortFirstName
                    : "LOGIN"}
                </span>
              </Link>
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
              href="/packages"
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
                        unoptimized={typeof activeImage.src === "string"}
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
                          unoptimized={typeof thumb.src === "string"}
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
                          ZERO HIDDEN WORKER FEES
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
                      {formatINR(pkg.mrp + addonsTotal + emergencyFee)}
                    </del>
                    <span className="bg-[#FF4D00] text-white px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                      {discountPct}% OFF
                    </span>
                  </div>

                  {(addonsTotal > 0 || emergencyFee > 0) && (
                    <p className="font-mono text-xs uppercase text-zinc-600 tabular-nums">
                      BASE {formatINR(pkg.price)}
                      {addonsTotal > 0 && (
                        <>
                          {" "}
                          +{" "}
                          <span className="font-bold text-[#FF4D00]">
                            {selectedAddonObjects.length} ADD-ON
                            {selectedAddonObjects.length > 1 ? "S" : ""} (
                            {formatINR(addonsTotal)})
                          </span>
                        </>
                      )}
                      {emergencyFee > 0 && (
                        <>
                          {" "}
                          +{" "}
                          <span className="font-bold text-[#FF4D00]">
                            EMERGENCY ({formatINR(emergencyFee)})
                          </span>
                        </>
                      )}
                    </p>
                  )}
                </div>

                {/* STEP 1: Pincode, Date & Time Slot Grid */}
                <div className="divide-y divide-[#111111] border-b border-[#111111]">
                  {/* Pincode Row */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase tracking-wider">
                      <label className="text-[#111111]" htmlFor="pdp-pincode">
                        01. DELIVERY PINCODE
                      </label>
                      <button
                        className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F9F9F8] px-2.5 py-1 text-[10px] font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                        disabled={detectingLocation}
                        type="button"
                        onClick={() => {
                          setPdpBookingNotice("");
                          void detectLocation().then((loc) => {
                            if (!loc) return;
                            if (loc.street) {
                              setStreetAddress((prev) => prev || loc.street);
                            }
                            if (loc.locality || loc.area) {
                              setLocalityArea(
                                (prev) => prev || loc.locality || loc.area
                              );
                            }
                            if (loc.city) {
                              setAddressCity((prev) => prev || loc.city);
                            }
                            if (loc.state) {
                              setAddressState((prev) => prev || loc.state);
                            }
                          });
                        }}
                      >
                        <LocateFixed className="h-3 w-3 text-[#FF4D00]" />
                        <span>
                          {detectingLocation ? "DETECTING..." : "AUTO DETECT"}
                        </span>
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF4D00]" />
                        <input
                          className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm font-bold text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                          id="pdp-pincode"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="ENTER 6-DIGIT PINCODE TO CHECK"
                          type="text"
                          value={pincode}
                          onChange={(e) => {
                            setPdpBookingNotice("");
                            setPincode(
                              e.target.value.replace(/\D/g, "").slice(0, 6)
                            );
                          }}
                        />
                      </div>
                      <button
                        className="h-11 shrink-0 border border-[#111111] bg-[#111111] px-4 font-mono text-xs font-bold uppercase text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer disabled:opacity-50"
                        disabled={pincodeStatus.state === "checking"}
                        type="button"
                        onClick={() => {
                          setPdpBookingNotice("");
                          void verifyPincode();
                        }}
                      >
                        {pincodeStatus.state === "checking"
                          ? "CHECKING..."
                          : pincodeStatus.state === "available"
                            ? "VERIFIED"
                            : "VERIFY"}
                      </button>
                    </div>
                    <div className="space-y-2 font-mono text-[11px] uppercase">
                      {locationError && (
                        <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-2.5 py-1.5 text-[10px] font-bold text-[#FF4D00]">
                          {locationError}
                        </p>
                      )}
                      {pincodeStatus.state === "available" ? (
                        <span className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F9F9F8] px-2.5 py-1 font-bold text-[#111111]">
                          <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                          <span>{pincodeStatus.message}</span>
                        </span>
                      ) : pincodeStatus.state === "unavailable" ? (
                        <div className="border border-[#FF4D00] bg-[#FF4D00]/10 p-2.5 space-y-2">
                          <p className="font-bold text-[#FF4D00]">
                            {pincodeStatus.message}
                          </p>
                          {pincodeStatus.activeZones.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[10px] text-zinc-600">
                                ACTIVE ZONES:
                              </span>
                              {pincodeStatus.activeZones
                                .slice(0, 5)
                                .map((zone) => (
                                  <button
                                    key={zone.zoneName}
                                    className="border border-[#111111] bg-white px-2 py-0.5 text-[10px] font-bold text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                                    type="button"
                                    onClick={() => {
                                      if (zone.pincodes[0]) {
                                        setPdpBookingNotice("");
                                        setPincode(zone.pincodes[0]);
                                      }
                                    }}
                                  >
                                    {zone.zoneName} ({zone.pincodes[0]})
                                  </button>
                                ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span
                          className={
                            pdpBookingNotice ? "font-bold text-[#FF4D00]" : "text-zinc-500"
                          }
                        >
                          {pdpBookingNotice || pincodeStatus.message}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Date Row */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]"
                        htmlFor="pdp-event-date"
                      >
                        02. CELEBRATION DATE
                      </label>
                      <button
                        aria-pressed={isEmergency}
                        className={`px-2.5 py-1 border border-[#111111] font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                          isEmergency
                            ? "bg-[#FF4D00] text-white"
                            : "bg-[#F9F9F8] text-[#111111] hover:bg-[#111111] hover:text-white"
                        }`}
                        type="button"
                        onClick={() => {
                          const next = !isEmergency;
                          setIsEmergency(next);
                          if (next) {
                            setEventDate(getIstDateString(0));
                          } else if (
                            eventDate <
                            getMinBookingDate(CUSTOMIZER_TIME_SLOTS, false)
                          ) {
                            setEventDate(getDefaultScheduledDate());
                          }
                        }}
                      >
                        {isEmergency
                          ? `EMERGENCY ON (+${formatINR(EMERGENCY_BOOKING_FEE)})`
                          : `EMERGENCY / CUSTOM (+${formatINR(EMERGENCY_BOOKING_FEE)})`}
                      </button>
                    </div>
                    <div className="relative">
                      <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF4D00]" />
                      <input
                        className="h-11 w-full border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="pdp-event-date"
                        min={minBookingDate}
                        type="date"
                        value={eventDate}
                        onChange={(e) => setEventDate(e.target.value)}
                      />
                    </div>
                    <p className="font-mono text-[10px] uppercase text-zinc-500">
                      {isEmergency
                        ? `Priority emergency dispatch active (+${formatINR(EMERGENCY_BOOKING_FEE)} service charge).`
                        : "Base starts tomorrow. Today only lists upcoming non-elapsed slots."}
                    </p>
                  </div>

                  {/* Arrival Slot Matrix */}
                  <div className="p-5 space-y-2.5">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                      {isEmergency
                        ? `03. CUSTOM EMERGENCY ARRIVAL TIME (+${formatINR(EMERGENCY_BOOKING_FEE)})`
                        : "03. 2-HOUR DECORATOR ARRIVAL SLOT"}
                    </p>
                    {isEmergency ? (
                      <div className="space-y-2.5">
                        <input
                          className="h-11 w-full border border-[#FF4D00] bg-white px-3.5 font-mono text-xs font-bold text-[#111111] focus:outline-none"
                          placeholder="e.g. ASAP (Within 90 mins) or 3:30 PM"
                          type="text"
                          value={customEmergencyTime}
                          onChange={(e) => setCustomEmergencyTime(e.target.value)}
                        />
                        <div className="grid grid-cols-2 border border-[#111111] divide-x divide-[#111111]">
                          {EMERGENCY_TIME_PRESETS.slice(0, 2).map((preset) => (
                            <button
                              key={preset}
                              className={`py-2 px-2 font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                                customEmergencyTime === preset
                                  ? "bg-[#111111] text-white"
                                  : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                              }`}
                              type="button"
                              onClick={() => setCustomEmergencyTime(preset)}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : availableSlots.length === 0 ? (
                      <div className="border border-[#FF4D00] bg-[#FF4D00]/10 p-3.5 space-y-2">
                        <p className="font-mono text-[11px] font-bold uppercase text-[#FF4D00]">
                          ALL STANDARD SLOTS FOR TODAY HAVE PASSED
                        </p>
                        <button
                          className="w-full bg-[#FF4D00] text-white py-2.5 px-3 font-mono text-[11px] font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer"
                          type="button"
                          onClick={() => setIsEmergency(true)}
                        >
                          BOOK EMERGENCY CUSTOM SLOT (+{formatINR(EMERGENCY_BOOKING_FEE)}) →
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 border border-[#111111]">
                        {availableSlots.map((slot, i) => {
                          const isSelected = activeSlot === slot;
                          return (
                            <button
                              key={slot}
                              aria-pressed={isSelected}
                              className={`h-11 px-3 font-mono text-xs font-bold uppercase transition-colors whitespace-nowrap cursor-pointer tabular-nums focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                                i % 2 === 0 && i + 1 < availableSlots.length
                                  ? "border-r border-[#111111]"
                                  : ""
                              } ${
                                i + 2 < availableSlots.length ||
                                (availableSlots.length > 2 &&
                                  i < availableSlots.length - (availableSlots.length % 2 || 2))
                                  ? "border-b border-[#111111]"
                                  : ""
                              } ${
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
                    )}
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
                  {pdpBookingNotice && pincodeStatus.state !== "available" && (
                    <div className="bg-[#FF4D00]/10 px-6 py-2.5 font-mono text-[11px] font-bold uppercase text-[#FF4D00]">
                      {pdpBookingNotice}
                    </div>
                  )}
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
                href="/#catalog-matrix"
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
                    href={`/package/${item.id}`}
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
                          unoptimized={typeof item.image === "string"}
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
                  unoptimized={typeof lightboxMedia.src === "string"}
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
            <div className="relative my-auto w-full max-w-2xl max-h-[92vh] overflow-y-auto border-2 border-[#111111] bg-white text-[#111111]">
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
                        </span>
                        {confirmedBooking.razorpayPaymentId && (
                          <>
                            {" "}
                            · Razorpay ID:{" "}
                            <span className="font-mono font-bold text-[#111111]">
                              {confirmedBooking.razorpayPaymentId}
                            </span>
                          </>
                        )}{" "}
                        — Paid{" "}
                        {formatINR(
                          confirmedBooking.paidAmount ?? payableNow
                        )}{" "}
                        online. Our stylist will message you on WhatsApp 45 mins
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
                        {formatReadableDate(eventDate)} · {effectiveSlotDisplay}
                      </span>
                    </div>
                    <div className="px-4 py-3 flex justify-between gap-4">
                      <span className="text-zinc-500 uppercase shrink-0">
                        NAVIGATION VENUE
                      </span>
                      <div className="text-right space-y-1">
                        <p className="font-bold">
                          {confirmedBooking.address} ({pincode})
                        </p>
                        {confirmedBooking.mapsUrl && (
                          <a
                            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#FF4D00] hover:underline"
                            href={confirmedBooking.mapsUrl}
                            rel="noopener noreferrer"
                            target="_blank"
                          >
                            <span>OPEN VENUE IN GOOGLE MAPS</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        )}
                      </div>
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
                      {formatReadableDate(eventDate)} · {effectiveSlotDisplay} · PINCODE{" "}
                      {pincode || "PENDING"}
                    </p>
                    {emergencyFee > 0 && (
                      <div className="flex items-center justify-between font-mono text-[#111111] border-t border-[#111111] pt-2">
                        <span>Emergency Priority Service</span>
                        <span className="font-bold text-[#FF4D00] tabular-nums">
                          +{formatINR(emergencyFee)}
                        </span>
                      </div>
                    )}
                    {deliveryFee > 0 && pincodeStatus.state === "available" && (
                      <div className="flex items-center justify-between font-mono text-[#111111] border-t border-[#111111] pt-2">
                        <span>Zone Delivery ({pincodeStatus.zoneName})</span>
                        <span className="font-bold text-[#FF4D00] tabular-nums">
                          +{formatINR(deliveryFee)}
                        </span>
                      </div>
                    )}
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
                    {couponDiscount > 0 && couponStatus.state === "valid" && (
                      <div className="flex items-center justify-between font-mono text-[#111111] border-t border-[#111111] pt-2">
                        <span>Coupon ({couponStatus.code})</span>
                        <span className="font-bold text-[#FF4D00] tabular-nums">
                          -{formatINR(couponDiscount)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    {user && (
                      <div className="border border-[#111111] bg-[#F9F9F8] px-3 py-2 font-mono text-[10px] font-bold uppercase text-[#111111]">
                        <span className="text-[#FF4D00] mr-1.5">●</span>
                        AUTO-FILLED FROM ACCOUNT: {user.name} ({user.email})
                      </div>
                    )}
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
                        EMAIL ADDRESS (FOR PAYMENT RECEIPT) *
                      </span>
                      <input
                        className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                        placeholder="you@example.com"
                        required
                        type="email"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                      />
                    </label>

                    <div className="border border-[#111111] bg-[#F9F9F8] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111] pb-2">
                        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]">
                          NAVIGATION &amp; DELIVERY ADDRESS (PIN {pincode})
                        </span>
                        <button
                          className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                          disabled={detectingLocation}
                          type="button"
                          onClick={() => {
                            setCheckoutError("");
                            void detectLocation().then((loc) => {
                              if (!loc) return;
                              if (loc.street) {
                                setStreetAddress(loc.street);
                              }
                              if (loc.locality || loc.area) {
                                setLocalityArea(loc.locality || loc.area);
                              }
                              if (loc.city) {
                                setAddressCity(loc.city);
                              }
                              if (loc.state) {
                                setAddressState(loc.state);
                              }
                            });
                          }}
                        >
                          <LocateFixed className="h-3 w-3 text-[#FF4D00]" />
                          <span>
                            {detectingLocation
                              ? "DETECTING GPS..."
                              : "AUTO-FILL GPS"}
                          </span>
                        </button>
                      </div>

                      {locationError && (
                        <p className="border border-[#FF4D00] bg-white px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                          {locationError}
                        </p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                            HOUSE / FLAT / FLOOR NO. *
                          </span>
                          <input
                            className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                            placeholder="e.g., Flat 402, Tower B, 4th Floor"
                            required
                            type="text"
                            value={houseFlat}
                            onChange={(e) => setHouseFlat(e.target.value)}
                          />
                        </label>

                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                            STREET / ROAD / COLONY *
                          </span>
                          <input
                            className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                            placeholder="e.g., Lotus Apartments Main Road"
                            required
                            type="text"
                            value={streetAddress}
                            onChange={(e) => setStreetAddress(e.target.value)}
                          />
                        </label>

                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                            AREA / SECTOR / LOCALITY *
                          </span>
                          <input
                            className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                            placeholder="e.g., Dwarka Sector 12"
                            required
                            type="text"
                            value={localityArea}
                            onChange={(e) => setLocalityArea(e.target.value)}
                          />
                        </label>

                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                            NEARBY LANDMARK *
                          </span>
                          <input
                            className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                            placeholder="e.g., Near Vegas Mall / Gate No. 2"
                            required
                            type="text"
                            value={landmark}
                            onChange={(e) => setLandmark(e.target.value)}
                          />
                        </label>

                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                            CITY *
                          </span>
                          <input
                            className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                            placeholder="e.g., New Delhi"
                            required
                            type="text"
                            value={addressCity}
                            onChange={(e) => setAddressCity(e.target.value)}
                          />
                        </label>

                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                            STATE
                          </span>
                          <input
                            className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                            placeholder="e.g., Delhi / Haryana / UP"
                            type="text"
                            value={addressState}
                            onChange={(e) => setAddressState(e.target.value)}
                          />
                        </label>
                      </div>

                      <label className="block">
                        <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                          DIRECTIONS / GATE ENTRY / LIFT NOTES (OPTIONAL)
                        </span>
                        <input
                          className="mt-1 h-10 w-full border border-[#111111] bg-white px-3 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                          placeholder="e.g., Home Terrace Setup · Lift Available · Call Security at Gate 1"
                          type="text"
                          value={accessNotes}
                          onChange={(e) => setAccessNotes(e.target.value)}
                        />
                      </label>

                      {(composedNavigationAddress || navigationMapsUrl) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-300 pt-2 font-mono text-[10px]">
                          <span className="text-zinc-600 truncate max-w-full sm:max-w-[70%]">
                            NAV: {composedNavigationAddress || localityArea}
                            {pincode ? ` - ${pincode}` : ""}
                          </span>
                          {navigationMapsUrl && (
                            <a
                              className="inline-flex items-center gap-1 font-bold uppercase text-[#FF4D00] hover:underline shrink-0"
                              href={navigationMapsUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              <span>VERIFY PIN ON MAPS</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 border border-[#111111] bg-[#F9F9F8] p-3.5">
                      <div>
                        <span className="block font-mono text-[11px] font-bold uppercase text-[#111111]">
                          RAZORPAY PAYMENT MODE *
                        </span>
                        <div className="mt-1.5 grid grid-cols-2 border border-[#111111] divide-x divide-[#111111]">
                          <button
                            aria-pressed={paymentMode === "advance"}
                            className={`h-10 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                              paymentMode === "advance"
                                ? "bg-[#111111] text-white"
                                : "bg-white text-[#111111]"
                            }`}
                            type="button"
                            onClick={() => {
                              setPaymentMode("advance");
                              resetCoupon();
                            }}
                          >
                            ₹499 ADVANCE LOCK
                          </button>
                          <button
                            aria-pressed={paymentMode === "full"}
                            className={`h-10 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                              paymentMode === "full"
                                ? "bg-[#111111] text-white"
                                : "bg-white text-[#111111]"
                            }`}
                            type="button"
                            onClick={() => {
                              setPaymentMode("full");
                              setCheckoutError("");
                            }}
                          >
                            PAY FULL ({formatINR(totalPrice)})
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-zinc-300 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            className="font-mono text-[11px] font-bold uppercase text-[#111111]"
                            htmlFor="checkout-coupon-code"
                          >
                            COUPON CHECK &amp; VERIFY (FULL PAY ONLY)
                          </label>
                          {paymentMode === "advance" ? (
                            <button
                              className="font-mono text-[10px] font-bold uppercase text-[#FF4D00] hover:underline cursor-pointer"
                              type="button"
                              onClick={() => {
                                setPaymentMode("full");
                                setCheckoutError("");
                              }}
                            >
                              SWITCH TO PAY FULL →
                            </button>
                          ) : (
                            (couponCode || couponStatus.state !== "idle") && (
                              <button
                                className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-zinc-600 hover:text-[#FF4D00] cursor-pointer"
                                type="button"
                                onClick={resetCoupon}
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>RESET</span>
                              </button>
                            )
                          )}
                        </div>
                        <div className="mt-1.5 flex gap-2">
                          <input
                            className="h-10 flex-1 border border-[#111111] bg-white px-3 font-mono text-xs uppercase text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none disabled:bg-zinc-100 disabled:text-zinc-400 disabled:cursor-not-allowed"
                            disabled={paymentMode !== "full"}
                            id="checkout-coupon-code"
                            placeholder={
                              paymentMode === "full"
                                ? "ENTER CODE (E.G. WELCOME15)"
                                : "SELECT PAY FULL ONLINE TO USE COUPON"
                            }
                            type="text"
                            value={couponCode}
                            onChange={(e) => {
                              setCouponCode(e.target.value.toUpperCase());
                              setCouponStatus({ state: "idle" });
                              setCheckoutError("");
                            }}
                          />
                          <button
                            className="h-10 shrink-0 border border-[#111111] bg-[#111111] px-4 font-mono text-[11px] font-bold uppercase text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors cursor-pointer disabled:opacity-50"
                            disabled={
                              paymentMode !== "full" ||
                              couponStatus.state === "checking" ||
                              !couponCode.trim()
                            }
                            type="button"
                            onClick={() => void verifyCouponCode()}
                          >
                            {couponStatus.state === "checking"
                              ? "CHECKING..."
                              : couponStatus.state === "valid"
                                ? "VERIFIED"
                                : "VERIFY"}
                          </button>
                        </div>

                        {paymentMode !== "full" ? (
                          <p className="mt-1.5 font-mono text-[10px] font-bold uppercase text-zinc-500">
                            COUPONS ONLY APPLY TO FULL ONLINE PAYMENT (NOT ₹499 ADVANCE LOCK)
                          </p>
                        ) : couponStatus.state === "valid" ? (
                          <div className="mt-2 border border-[#111111] bg-white px-2.5 py-2 font-mono text-[10px]">
                            <p className="inline-flex items-center gap-1.5 font-bold uppercase text-[#111111]">
                              <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                              <span>{couponStatus.message}</span>
                            </p>
                            {couponStatus.description && (
                              <p className="mt-0.5 text-zinc-500">
                                {couponStatus.description}
                              </p>
                            )}
                          </div>
                        ) : couponStatus.state === "invalid" ? (
                          <p className="mt-2 border border-[#FF4D00] bg-white px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                            {couponStatus.message}
                          </p>
                        ) : (
                          <p className="mt-1.5 font-mono text-[10px] uppercase text-zinc-500">
                            ENTER ADMIN COUPON CODE &amp; CLICK VERIFY BEFORE PAYMENT
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {checkoutError && (
                    <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3 py-2 font-mono text-xs font-bold text-[#FF4D00]">
                      {checkoutError}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-4 border-t border-[#111111] pt-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-zinc-500">
                        TOTAL {formatINR(totalPrice)}
                        {couponDiscount > 0 ? (
                          <span className="ml-1.5 line-through text-zinc-400">
                            {formatINR(subtotalBeforeCoupon)}
                          </span>
                        ) : null}{" "}
                        · PAY NOW VIA RAZORPAY
                      </p>
                      <p className="font-mono text-2xl font-bold text-[#111111] tabular-nums">
                        {formatINR(payableNow)}
                      </p>
                    </div>
                    <button
                      className="h-12 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                      disabled={submittingPayment}
                      type="submit"
                    >
                      {submittingPayment
                        ? "OPENING RAZORPAY..."
                        : `PAY ${formatINR(payableNow)} & LOCK →`}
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
