"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  LocateFixed,
  Sparkles,
} from "lucide-react";

import { InteractiveDecorGrid } from "@/components/himnts/hero/InteractiveDecorGrid";
import {
  SWISS_CATALOG,
  formatINR,
  type SwissOccasionKey,
  type SwissSetupSpec,
} from "@/data/himnts-catalog";
import { usePincodeCheck } from "@/lib/use-pincode-check";

interface InteractiveHeroSectionProps {
  onBookSetup: (setup: SwissSetupSpec | null, verifiedPincode?: string) => void;
  onExploreCatalog: (occasion?: SwissOccasionKey) => void;
}

interface OccasionContextOption {
  key: SwissOccasionKey;
  label: string;
  headlineWord: string;
  contextNote: string;
  accentHex: string;
}

const HERO_CONTEXTS: OccasionContextOption[] = [
  {
    key: "BIRTHDAY",
    label: "BIRTHDAYS",
    headlineWord: "MILESTONE ARCHES",
    contextNote:
      "Double-stuffed chrome balloons, rose-gold sequin walls, and warm LED signage styled in 60 minutes.",
    accentHex: "#FF4D00",
  },
  {
    key: "ANNIVERSARY",
    label: "ANNIVERSARY",
    headlineWord: "CANDLELIGHT SUITES",
    contextNote:
      "Fairy-light canopies, flickering glass pillar candles, and fresh coral rose petals set up discreetly.",
    accentHex: "#E11D48",
  },
  {
    key: "WELCOME BABY",
    label: "BABY WELCOME",
    headlineWord: "PASTEL CLOUDS",
    contextNote:
      "Matte ivory, sage, and blush organic garlands paired with curved acrylic arches and custom decals.",
    accentHex: "#D97706",
  },
  {
    key: "FESTIVE",
    label: "HALDI & FESTIVE",
    headlineWord: "MARIGOLD STAGES",
    contextNote:
      "Freestanding brushed brass floral rings, fresh mandi marigolds, and zero-nail sheer drapes.",
    accentHex: "#EA580C",
  },
  {
    key: "PROPOSAL",
    label: "PROPOSALS",
    headlineWord: "STARLIGHT SUITES",
    contextNote:
      "Glowing MARRY ME marquee letters, hurricane candle trails, and champagne chrome clusters.",
    accentHex: "#FF4D00",
  },
  {
    key: "CUSTOM",
    label: "CUSTOM NEON",
    headlineWord: "BESPOKE STUDIOS",
    contextNote:
      "8x8 ft metallic sequin backdrops, personalized script neon boards, and tiered cake pedestals.",
    accentHex: "#FF4D00",
  },
];

const QUICK_PINCODES = ["110075", "110048", "122001", "201301"] as const;

export function InteractiveHeroSection({
  onBookSetup,
  onExploreCatalog,
}: InteractiveHeroSectionProps) {
  const [selectedContextKey, setSelectedContextKey] =
    useState<SwissOccasionKey>("BIRTHDAY");
  const [spotlightPos, setSpotlightPos] = useState({ x: 50, y: 50, active: false });

  const {
    pincode,
    setPincode,
    verifyPincode,
    detectLocation,
    detectingLocation,
    locationError,
    status: pincodeStatus,
  } = usePincodeCheck();

  const matchingSetups = useMemo(() => {
    const matched = SWISS_CATALOG.filter(
      (item) => item.occasion === selectedContextKey
    );
    return matched.length > 0 ? matched : SWISS_CATALOG;
  }, [selectedContextKey]);

  const [slideIndex, setSlideIndex] = useState(0);
  const safeIndex = slideIndex % matchingSetups.length;
  const activeSetup = matchingSetups[safeIndex] ?? SWISS_CATALOG[0];

  const activeContext =
    HERO_CONTEXTS.find((ctx) => ctx.key === selectedContextKey) ??
    HERO_CONTEXTS[0];

  const handleSelectContext = useCallback((key: SwissOccasionKey) => {
    setSelectedContextKey(key);
    setSlideIndex(0);
  }, []);

  const stepSlide = useCallback(
    (delta: number) => {
      setSlideIndex((prev) => {
        const len = matchingSetups.length;
        return (prev + delta + len) % len;
      });
    },
    [matchingSetups.length]
  );

  // Gently advance setup preview inside the same occasion unless the user is interacting
  useEffect(() => {
    if (matchingSetups.length <= 1 || spotlightPos.active) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % matchingSetups.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [matchingSetups.length, spotlightPos.active]);

  const verifiedPinForBooking =
    pincodeStatus.state === "available" ? pincodeStatus.pincode : "";

  const headlineWords = [
    "PRECISION",
    "EVENT",
    "DECORATION.",
    "STYLED",
    "IN",
    "90",
    "MIN.",
  ];

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label="Interactive Delhi NCR event decoration studio showcase"
        className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]"
      >
        {/* LEFT 6 COLUMNS: INTERACTIVE CANVAS + CONTEXT SELECTOR + LIVE PINCODE */}
        <div className="lg:col-span-6 relative overflow-hidden flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#111111] bg-[#F9F9F8]">
          {/* ReactBits-style Interactive Background Canvas */}
          <InteractiveDecorGrid accentHex={activeContext.accentHex} />

          <div className="relative z-10 p-6 sm:p-10 lg:p-12 space-y-6 my-auto">
            {/* Live Context Pill-Free Kicker */}
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <span className="text-[#FF4D00] inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                DELHI NCR · SAME-DAY EVENT STYLING
              </span>
              <span className="text-zinc-600 tabular-nums">
                {activeContext.headlineWord}
              </span>
            </div>

            {/* Kinetic Staggered Word Headline (BlurText / SplitText style) */}
            <h1 className="text-4xl sm:text-5xl xl:text-[3.45rem] font-black tracking-tighter leading-[0.95] uppercase text-[#111111] max-w-2xl">
              {headlineWords.map((word, idx) => (
                <motion.span
                  key={word}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  className="inline-block mr-[0.22em]"
                  initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                  transition={{
                    duration: 0.32,
                    delay: idx * 0.045,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  {word}
                </motion.span>
              ))}
            </h1>

            {/* Dynamic Occasion Context Paragraph */}
            <AnimatePresence mode="wait">
              <motion.p
                key={activeContext.key}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-xl text-base sm:text-lg leading-relaxed text-zinc-800 font-medium"
                exit={{ opacity: 0, y: -4 }}
                initial={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.18 }}
              >
                {activeContext.contextNote}
              </motion.p>
            </AnimatePresence>

            {/* Interactive Celebration Theme Selector */}
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-600">
                01 / SELECT CELEBRATION TO PREVIEW LIVE SETUPS
              </p>
              <div
                aria-label="Preview celebration theme"
                className="flex flex-wrap gap-1.5"
                role="tablist"
              >
                {HERO_CONTEXTS.map((ctx) => {
                  const active = ctx.key === selectedContextKey;
                  return (
                    <button
                      key={ctx.key}
                      aria-selected={active}
                      className={`px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                        active
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "border-[#111111]/40 bg-white/90 text-[#111111] hover:border-[#111111] hover:bg-white"
                      }`}
                      role="tab"
                      type="button"
                      onClick={() => handleSelectContext(ctx.key)}
                    >
                      {ctx.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Inline Pincode Dispatch Checker */}
            <div className="border border-[#111111] bg-white/95 backdrop-blur-xs p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
                <span className="text-zinc-600">
                  02 / CHECK 90-MIN SLOT AVAILABILITY IN YOUR PINCODE
                </span>
                <button
                  className="inline-flex items-center gap-1 text-[#FF4D00] hover:text-[#111111] cursor-pointer disabled:opacity-50"
                  disabled={detectingLocation}
                  type="button"
                  onClick={() => void detectLocation()}
                >
                  <LocateFixed className="h-3 w-3" />
                  <span>{detectingLocation ? "LOCATING..." : "USE GPS"}</span>
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  aria-label="Enter 6-digit Delhi NCR pincode"
                  className="h-10 flex-1 rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold tracking-[0.18em] text-[#111111] placeholder:text-zinc-400 focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="110075"
                  type="text"
                  value={pincode}
                  onChange={(e) =>
                    setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
                <button
                  className="h-10 px-4 rounded-none bg-[#111111] font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  type="button"
                  onClick={() => void verifyPincode()}
                >
                  {pincodeStatus.state === "checking"
                    ? "CHECKING..."
                    : "VERIFY ZONE"}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5 text-zinc-500">
                  <span>TRY:</span>
                  {QUICK_PINCODES.map((pin) => (
                    <button
                      key={pin}
                      className="underline underline-offset-2 text-[#111111] hover:text-[#FF4D00] cursor-pointer tabular-nums"
                      type="button"
                      onClick={() => setPincode(pin)}
                    >
                      {pin}
                    </button>
                  ))}
                </div>

                {pincodeStatus.state === "available" && (
                  <span className="font-bold text-[#111111] inline-flex items-center gap-1">
                    <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                    {pincodeStatus.zoneName} · {pincodeStatus.expressSla}
                  </span>
                )}
                {pincodeStatus.state === "unavailable" && (
                  <span className="font-bold text-[#FF4D00]">
                    {pincodeStatus.message}
                  </span>
                )}
                {locationError && (
                  <span className="font-bold text-[#FF4D00]">
                    {locationError}
                  </span>
                )}
              </div>
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-wrap items-stretch gap-3 pt-1">
              <button
                className="inline-flex items-center gap-2 rounded-none bg-[#FF4D00] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                type="button"
                onClick={() =>
                  onBookSetup(activeSetup, verifiedPinForBooking)
                }
              >
                <span>BOOK {activeSetup.sku} SETUP</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                className="rounded-none border border-[#111111] bg-white px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                type="button"
                onClick={() => onExploreCatalog(selectedContextKey)}
              >
                FILTER {activeContext.label} IN CATALOG
              </button>
            </div>
          </div>

          {/* Bottom Architectural Spec Strip */}
          <div className="relative z-10 grid grid-cols-3 border-t border-[#111111] divide-x divide-[#111111] bg-white font-mono">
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

        {/* RIGHT 6 COLUMNS: REACTBITS SPOTLIGHT INTERACTIVE STAGE */}
        <div
          className="lg:col-span-6 relative min-h-[420px] sm:min-h-[480px] lg:min-h-[580px] bg-[#111111] overflow-hidden flex flex-col justify-between"
          onMouseLeave={() =>
            setSpotlightPos((prev) => ({ ...prev, active: false }))
          }
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            setSpotlightPos({ x, y, active: true });
          }}
        >
          {/* Animated Crossfading Theme Photography */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSetup.id}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0"
              exit={{ opacity: 0.25 }}
              initial={{ opacity: 0.35, scale: 1.03 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <Image
                alt={activeSetup.imageAlt}
                className="object-cover object-center"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={activeSetup.image}
              />
            </motion.div>
          </AnimatePresence>

          {/* Contrast Scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/95 via-[#111111]/25 to-[#111111]/55"
          />

          {/* ReactBits SpotlightCard Magnetic Cursor Light Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: spotlightPos.active ? 1 : 0,
              background: `radial-gradient(360px circle at ${spotlightPos.x}% ${spotlightPos.y}%, rgba(255, 77, 0, 0.22), transparent 65%)`,
            }}
          />

          {/* Top Bar: Active Setup SKU & Carousel Controls */}
          <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/15 bg-[#111111]/85 backdrop-blur-xs px-4 sm:px-6 py-3 text-white">
            <div className="font-mono text-[11px] font-bold uppercase tracking-wider truncate">
              <span className="text-[#FF4D00] mr-1.5">●</span>
              {activeSetup.sku} · {activeSetup.title}
            </div>

            {matchingSetups.length > 1 && (
              <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px]">
                <span className="text-zinc-400 mr-1 tabular-nums">
                  0{safeIndex + 1}/0{matchingSetups.length}
                </span>
                <button
                  aria-label="Previous setup in theme"
                  className="flex h-7 w-7 items-center justify-center border border-white/25 bg-[#111111] hover:border-[#FF4D00] hover:text-[#FF4D00] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => stepSlide(-1)}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  aria-label="Next setup in theme"
                  className="flex h-7 w-7 items-center justify-center border border-white/25 bg-[#111111] hover:border-[#FF4D00] hover:text-[#FF4D00] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => stepSlide(1)}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Bottom Interactive Spec Drawer + Action Footer */}
          <div className="relative z-10 mt-auto border-t border-white/20 bg-[#111111]/92 backdrop-blur-xs p-5 sm:p-6 space-y-4 text-white">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-300">
                  <span>{activeSetup.occasion}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3 text-[#FF4D00]" />
                    {activeSetup.setupTime} SETUP
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
                  {activeSetup.title}
                </h2>
              </div>

              <div className="text-right font-mono tabular-nums">
                <span className="text-xs text-zinc-400 line-through mr-2">
                  {formatINR(activeSetup.mrp)}
                </span>
                <span className="text-2xl font-black text-white">
                  {formatINR(activeSetup.price)}
                </span>
              </div>
            </div>

            {/* Live Spec Grid */}
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-y border-white/15 py-3 font-mono text-[11px] text-zinc-200">
              {activeSetup.specs.map((spec) => (
                <div key={spec} className="flex items-center gap-1.5 truncate">
                  <Check className="h-3 w-3 text-[#FF4D00] shrink-0" />
                  <span className="truncate">{spec}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                className="inline-flex items-center gap-2 rounded-none bg-[#FF4D00] px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-[#111111] transition-colors cursor-pointer"
                type="button"
                onClick={() =>
                  onBookSetup(activeSetup, verifiedPinForBooking)
                }
              >
                <span>CONFIGURE &amp; LOCK FOR ₹499</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                className="inline-flex items-center gap-1 font-mono text-xs font-bold uppercase tracking-wider text-zinc-200 hover:text-[#FF4D00] transition-colors"
                href={`/package/${activeSetup.packageSlug}`}
              >
                <span>INSPECT FULL SPEC</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
