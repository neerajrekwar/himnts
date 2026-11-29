#!/usr/bin/env node
/**
 * Himnts Admin Terminal Seed & CRUD CLI
 *
 * Usage:
 *   npm run admin:seed [-- --force --admin-email admin@himnts.in --admin-password <secret>]
 *   npm run admin:cli                                            # Interactive menu (TTY) or help
 *   npm run admin:cli -- status
 *   npm run admin:cli -- list <resource>
 *   npm run admin:cli -- get <resource> <id|slug|code>
 *   npm run admin:cli -- create <resource> [--field value ...] [--json '{...}']
 *   npm run admin:cli -- update <resource> <id|slug|code> [--field value ...] [--json '{...}']
 *   npm run admin:cli -- delete <resource> <id|slug|code>
 *   npm run admin:cli -- admin <status|set|reset> [--email ...] [--password ...]
 */

import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { Redis } from "@upstash/redis";

const REDIS_STORE_KEY = "himnts:admin:cms:v1";
const LOCAL_FALLBACK_FILE = path.join(os.tmpdir(), "himnts-admin-store.json");

const RESOURCE_MAP = {
  categories: "categories",
  category: "categories",
  packages: "packages",
  package: "packages",
  blogs: "blogs",
  blog: "blogs",
  coupons: "coupons",
  coupon: "coupons",
  bookings: "bookings",
  booking: "bookings",
  "service-areas": "serviceAreas",
  serviceareas: "serviceAreas",
  areas: "serviceAreas",
  addons: "addons",
  addon: "addons",
  settings: "settings",
};

const VALID_CATEGORY_GROUPS = ["Wedding", "Personal", "Corporate", "Festive", "Custom"];
const VALID_PACKAGE_STATUSES = ["Active", "Draft", "Archived"];
const VALID_BLOG_STATUSES = ["Published", "Draft", "Scheduled"];
const VALID_BOOKING_STATUSES = [
  "Confirmed",
  "Stylist Assigned",
  "In Progress",
  "Completed",
  "Pickup Pending",
  "Cancelled",
];
const VALID_PAYMENT_STATUSES = ["Paid", "Pay After Setup", "Refunded"];
const VALID_ADDON_INPUTS = ["none", "digits", "text"];

async function loadEnvFiles() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(process.cwd(), filename);
    try {
      const content = await fs.readFile(filePath, "utf8");
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith("#")) continue;
        const eqIndex = line.indexOf("=");
        if (eqIndex <= 0) continue;
        const key = line.slice(0, eqIndex).trim();
        if (!key || process.env[key] !== undefined) continue;
        let value = line.slice(eqIndex + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        process.env[key] = value;
      }
    } catch {
      // Optional env file not present
    }
  }
}

function getRedisClient() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function getStorageDriver() {
  return getRedisClient() ? "upstash-redis" : "server-file";
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function sanitizeSafeUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
}

function toBoolean(val, fallback = false) {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (["true", "1", "yes", "y"].includes(lower)) return true;
    if (["false", "0", "no", "n"].includes(lower)) return false;
  }
  return fallback;
}

function toNumber(val, fallback = 0) {
  if (val === undefined || val === null || val === "") return fallback;
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function toStringArray(val) {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(/[|,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function createInitialSeed() {
  const now = new Date().toISOString();
  return {
    credential: null,
    categories: [
      {
        id: "cat-birthday",
        name: "Kids & Milestone Birthdays",
        slug: "kids-milestone-birthdays",
        group: "Personal",
        description:
          "Shimmer sequin walls, chrome balloon arches, neon signage, and foil milestone clusters.",
        startingPrice: 1799,
        displayOrder: 1,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-wedding-haldi",
        name: "Haldi Ceremony Decor",
        slug: "wedding-haldi-decor",
        group: "Wedding",
        description:
          "Fresh marigold drapes, brass floral rings, urlis, and sunny yellow seating backdrops for intimate home Haldi.",
        startingPrice: 4999,
        displayOrder: 2,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-wedding-mehendi",
        name: "Mehendi Lounge & Canopy",
        slug: "wedding-mehendi-decor",
        group: "Wedding",
        description:
          "Emerald & fuchsia drapes, gota patti hangings, cane swings, and cushion floor seating.",
        startingPrice: 5499,
        displayOrder: 3,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-wedding-sangeet",
        name: "Sangeet & Intimate Reception",
        slug: "wedding-sangeet-reception",
        group: "Wedding",
        description:
          "Warm fairy-light curtains, champagne shimmer walls, floral arches, and couple monogram neon.",
        startingPrice: 6999,
        displayOrder: 4,
        isActive: true,
        isFeatured: false,
        updatedAt: now,
      },
      {
        id: "cat-baby-shower",
        name: "Baby Shower & Welcome Baby",
        slug: "baby-shower-welcome-baby",
        group: "Personal",
        description:
          "Soft pastel ivory, blush, and sage organic arches with curved ribbed backdrops and pampas grass.",
        startingPrice: 2999,
        displayOrder: 5,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-inauguration",
        name: "Inauguration & Grand Opening",
        slug: "inauguration-grand-opening",
        group: "Corporate",
        description:
          "Entrance balloon columns, velvet ribbon-cutting stands, marigold torans, and branded welcome easels.",
        startingPrice: 3999,
        displayOrder: 6,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-office-achievement",
        name: "Office Achievement & Corporate Milestones",
        slug: "office-achievement-corporate",
        group: "Corporate",
        description:
          "Brand-color balloon garlands, milestone number towers, stage backdrops, and team celebration walls.",
        startingPrice: 4499,
        displayOrder: 7,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-anniversary",
        name: "Romantic Room & Anniversary",
        slug: "romantic-room-anniversary",
        group: "Personal",
        description:
          "Candlelight canopies, fresh rose petal trails, ceiling champagne balloons, and warm fairy drapes.",
        startingPrice: 2499,
        displayOrder: 8,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
      {
        id: "cat-proposal",
        name: "Proposals & Marry Me Setups",
        slug: "proposals-marry-me",
        group: "Personal",
        description:
          "Glowing LED marquee letters, glass hurricane candles, and intimate terrace or suite styling.",
        startingPrice: 4499,
        displayOrder: 9,
        isActive: true,
        isFeatured: false,
        updatedAt: now,
      },
      {
        id: "cat-custom-neon",
        name: "Custom Neon & Backdrop Studio",
        slug: "custom-neon-backdrop-studio",
        group: "Custom",
        description:
          "Personalized script name neon boards, mirror acrylic cutouts, and bespoke shimmer walls.",
        startingPrice: 5999,
        displayOrder: 10,
        isActive: true,
        isFeatured: true,
        updatedAt: now,
      },
    ],
    packages: [
      {
        id: "rose-gold-sequin-arch",
        title: "Rose Gold Sequin Arch Setup",
        slug: "rose-gold-sequin-arch",
        categoryId: "cat-birthday",
        categoryName: "Kids & Milestone Birthdays",
        price: 2499,
        mrp: 3200,
        duration: "60–75 mins",
        spaceRequired: "8ft x 8ft wall",
        highlights: [
          "150 Metallic & Chrome Balloons",
          "1 Happy Birthday Neon Sign (Rented)",
          "Sequin Shimmer Wall Backdrop (Rented)",
          "Zero-Damage 3M Wall Adhesive",
        ],
        description:
          "Signature milestone birthday installation with rose-gold shimmer panels, blush & champagne chrome arch, and glowing warm-white neon.",
        status: "Active",
        isFeatured: true,
        sameDayEligible: true,
        updatedAt: now,
      },
      {
        id: "candlelight-canopy-suite",
        title: "Candlelight Canopy & Rose Suite",
        slug: "candlelight-canopy-suite",
        categoryId: "cat-anniversary",
        categoryName: "Romantic Room & Anniversary",
        price: 2999,
        mrp: 3999,
        duration: "75 mins",
        spaceRequired: "Bedroom / Suite",
        highlights: [
          "Warm Fairy Curtain + 24 LED Pillar Candles",
          "Fresh Rose-Coral Petal Bed & Pathway",
          "30 Champagne Ceiling Balloons with Ribbons",
        ],
        description:
          "Intimate anniversary room transformation styled cleanly in 75 minutes with warm lighting and fresh rose petals.",
        status: "Active",
        isFeatured: true,
        sameDayEligible: true,
        updatedAt: now,
      },
      {
        id: "pastel-cloud-welcome-baby",
        title: "Pastel Cloud Welcome Baby",
        slug: "pastel-cloud-welcome-baby",
        categoryId: "cat-baby-shower",
        categoryName: "Baby Shower & Welcome Baby",
        price: 3499,
        mrp: 4500,
        duration: "90 mins",
        spaceRequired: "8ft x 8ft wall",
        highlights: [
          "Curved Ivory Ribbed Arch + Name Vinyl",
          "180 Ivory, Blush & Champagne Balloons",
          "Botanical Pampas Accents & Soft Uplights",
        ],
        description:
          "Refined pastel welcome-home and baby shower backdrop designed for sunlit modern apartments.",
        status: "Active",
        isFeatured: true,
        sameDayEligible: true,
        updatedAt: now,
      },
      {
        id: "marigold-brass-haldi-ring",
        title: "Marigold & Brass Haldi Ring",
        slug: "marigold-brass-haldi-ring",
        categoryId: "cat-wedding-haldi",
        categoryName: "Haldi Ceremony Decor",
        price: 5499,
        mrp: 6999,
        duration: "90 mins",
        spaceRequired: "10ft x 8ft wall",
        highlights: [
          "7 ft Brushed Brass Ring with Fresh Marigolds",
          "Ivory Drape Backdrop + Warm Fairy Lights",
          "2 Brass Urlis with Floating Rose Petals",
        ],
        description:
          "Editorial intimate home Haldi stage with fresh marigold garlands, warm ivory curtains, and traditional brass accents.",
        status: "Active",
        isFeatured: true,
        sameDayEligible: true,
        updatedAt: now,
      },
      {
        id: "mehendi-gota-canopy",
        title: "Emerald & Gota Mehendi Lounge",
        slug: "mehendi-gota-canopy",
        categoryId: "cat-wedding-mehendi",
        categoryName: "Mehendi Lounge & Canopy",
        price: 6299,
        mrp: 7800,
        duration: "105 mins",
        spaceRequired: "10ft x 8ft area",
        highlights: [
          "Emerald & Fuchsia Drape Canopy with Gota Hangings",
          "Rented Cane Loveseat + 6 Embroidered Cushions",
          "Fresh Marigold & Jasmine Garland Framing",
        ],
        description:
          "Vibrant home Mehendi seating lounge crafted for courtyard, terrace, or apartment living-room ceremonies.",
        status: "Active",
        isFeatured: false,
        sameDayEligible: false,
        updatedAt: now,
      },
      {
        id: "grand-store-inauguration",
        title: "Grand Store Inauguration Arch & Ribbon",
        slug: "grand-store-inauguration",
        categoryId: "cat-inauguration",
        categoryName: "Inauguration & Grand Opening",
        price: 4499,
        mrp: 5600,
        duration: "75 mins",
        spaceRequired: "Storefront / Entrance",
        highlights: [
          "Full 14ft Brand-Color Chrome Entrance Arch",
          "Velvet Ribbon-Cutting Stand & Brass Scissors",
          "Fresh Marigold Toran + Welcome Easel Board",
        ],
        description:
          "Turnkey retail boutique, clinic, or office inauguration setup delivered early morning before opening bell.",
        status: "Active",
        isFeatured: true,
        sameDayEligible: true,
        updatedAt: now,
      },
      {
        id: "office-achievement-wall",
        title: "Corporate Milestone & Office Achievement Wall",
        slug: "office-achievement-wall",
        categoryId: "cat-office-achievement",
        categoryName: "Office Achievement & Corporate Milestones",
        price: 5899,
        mrp: 7200,
        duration: "90 mins",
        spaceRequired: "10ft x 8ft lobby",
        highlights: [
          "Custom Brand-Palette Organic Balloon Wall",
          "40-inch Metallic Milestone Foil Number Towers",
          "Branded Acrylic Header + Photo-Op Backdrop",
        ],
        description:
          "Celebrate funding rounds, quarterly targets, product launches, and work anniversaries across Delhi NCR offices.",
        status: "Active",
        isFeatured: false,
        sameDayEligible: true,
        updatedAt: now,
      },
      {
        id: "golden-hour-neon-studio",
        title: "Golden Hour Shimmer & Neon Studio",
        slug: "golden-hour-neon-studio",
        categoryId: "cat-custom-neon",
        categoryName: "Custom Neon & Backdrop Studio",
        price: 6499,
        mrp: 7999,
        duration: "90 mins",
        spaceRequired: "8ft x 8ft wall",
        highlights: [
          "8x8 ft Gold Metallic Shimmer Sequin Wall",
          "Custom Personalized Warm Script Neon Sign",
          "2 Acrylic Cake Plinths + Sculpted Clusters",
        ],
        description:
          "Bespoke studio-grade photo backdrop tailored with your custom script neon sign and metallic balloon sculpture.",
        status: "Active",
        isFeatured: true,
        sameDayEligible: false,
        updatedAt: now,
      },
    ],
    blogs: [
      {
        id: "blog-haldi-mehendi-guide",
        title: "How to Style an Intimate Home Haldi & Mehendi Without Wall Damage",
        slug: "intimate-home-haldi-mehendi-decor-guide",
        category: "Wedding",
        author: "Riya Malhotra",
        excerpt:
          "Learn how freestanding brass floral rings, fresh marigold garlands, and warm ivory drapes transform an apartment living room in under 90 minutes.",
        content:
          "Intimate home wedding ceremonies are now the centerpiece of modern Delhi NCR celebrations. Instead of nailing hooks into painted walls, start with a weighted 7-foot brass ring frame draped in ivory sheer fabric.\n\nLayer fresh orange and yellow marigold strings asymmetrically so the frame remains airy in daylight photos. Finish with two hammered brass urlis filled with water, rose petals, and floating candles at floor level.",
        coverImageUrl: "/packages/marigold-brass-haldi-ring",
        seoTitle: "Home Haldi & Mehendi Decor Guide | Himnts",
        seoDescription:
          "Zero-damage Haldi and Mehendi home decoration checklist for Delhi NCR apartments.",
        readTime: "4 min read",
        status: "Published",
        publishedAt: "2026-11-18",
        updatedAt: now,
      },
      {
        id: "blog-office-inauguration-checklist",
        title: "Store Inauguration & Office Achievement Decor: The 60-Minute Checklist",
        slug: "store-inauguration-office-achievement-checklist",
        category: "Corporate",
        author: "Arjun Khanna",
        excerpt:
          "From brand-matched chrome entrance arches to velvet ribbon-cutting stands, here is everything facilities teams book for launch day.",
        content:
          "Whether you are opening a flagship boutique in South Delhi or celebrating a quarterly sales milestone in Cyber City, first impressions happen at the reception threshold.\n\nPair a double-stuffed matte and chrome balloon arch in your brand palette with a custom acrylic milestone board. Always schedule installation 90 minutes before press or team arrival.",
        coverImageUrl: "/packages/grand-store-inauguration",
        seoTitle: "Store Inauguration & Corporate Decor Ideas | Himnts",
        seoDescription:
          "Same-day inauguration ribbon cutting and office achievement backdrop ideas in Delhi NCR.",
        readTime: "3 min read",
        status: "Published",
        publishedAt: "2026-11-12",
        updatedAt: now,
      },
      {
        id: "blog-rose-gold-birthday",
        title: "Why Rose-Gold Sequin Shimmer Walls Dominate Milestone Birthdays",
        slug: "rose-gold-sequin-shimmer-wall-birthdays",
        category: "Birthdays",
        author: "Meera Nair",
        excerpt:
          "Discover why shimmering sequin panels paired with warm-white neon and blush chrome arches photograph twice as brightly in evening room lighting.",
        content:
          "Traditional matte vinyl banners often look flat in indoor apartment lighting. Kinetic rose-gold sequin panels catch ambient warm light and create subtle depth behind the cake table.\n\nPair the wall with 150 mixed-size blush, pearl, and chrome gold balloons plus oversized 32-inch foil age numbers for a clean studio finish.",
        coverImageUrl: "/packages/rose-gold-sequin-arch",
        seoTitle: "Rose Gold Birthday Backdrop Ideas | Himnts",
        seoDescription:
          "Why rose-gold sequin arches and warm neon signs are the #1 birthday setup in Delhi NCR.",
        readTime: "5 min read",
        status: "Published",
        publishedAt: "2026-11-05",
        updatedAt: now,
      },
      {
        id: "blog-baby-shower-pastels",
        title: "Modern Pastel Baby Shower Color Palettes Beyond Blue & Pink",
        slug: "modern-pastel-baby-shower-color-palettes",
        category: "Baby Shower",
        author: "Riya Malhotra",
        excerpt:
          "Explore sage eucalyptus, warm sand, ivory pearl, and muted blush palettes tailored for contemporary Welcome Baby celebrations.",
        content:
          "Parents are increasingly choosing serene architectural tones—ivory, sand, sage green, and warm champagne—that blend effortlessly with modern living room interiors.\n\nAdding dried pampas stems and a curved cream acrylic backdrop creates an elevated photo zone that looks timeless in family albums.",
        coverImageUrl: "/packages/pastel-cloud-welcome-baby",
        seoTitle: "Pastel Baby Shower & Welcome Baby Themes | Himnts",
        seoDescription:
          "Curated neutral and pastel baby shower decoration palettes for home celebrations.",
        readTime: "4 min read",
        status: "Draft",
        publishedAt: "2026-11-28",
        updatedAt: now,
      },
    ],
    coupons: [
      {
        id: "cpn-welcome15",
        code: "WELCOME15",
        description: "15% off first celebration booking across all categories",
        discountType: "percentage",
        discountValue: 15,
        minOrderValue: 1799,
        maxDiscount: 750,
        usageLimit: 500,
        usedCount: 214,
        applicableCategory: "All Categories",
        expiresAt: "2026-12-31",
        isActive: true,
        updatedAt: now,
      },
      {
        id: "cpn-haldi500",
        code: "HALDI500",
        description: "Flat ₹500 off Wedding Haldi & Mehendi home setups",
        discountType: "flat",
        discountValue: 500,
        minOrderValue: 4500,
        maxDiscount: 500,
        usageLimit: 200,
        usedCount: 78,
        applicableCategory: "Haldi Ceremony Decor",
        expiresAt: "2026-12-31",
        isActive: true,
        updatedAt: now,
      },
      {
        id: "cpn-corp20",
        code: "OFFICE20",
        description: "20% corporate discount on Inauguration & Office Achievements",
        discountType: "percentage",
        discountValue: 20,
        minOrderValue: 3999,
        maxDiscount: 1500,
        usageLimit: 150,
        usedCount: 41,
        applicableCategory: "Office Achievement & Corporate Milestones",
        expiresAt: "2027-01-31",
        isActive: true,
        updatedAt: now,
      },
      {
        id: "cpn-baby300",
        code: "BABY300",
        description: "Flat ₹300 off Baby Shower & Welcome Baby pastel themes",
        discountType: "flat",
        discountValue: 300,
        minOrderValue: 2500,
        maxDiscount: 300,
        usageLimit: 250,
        usedCount: 93,
        applicableCategory: "Baby Shower & Welcome Baby",
        expiresAt: "2026-12-25",
        isActive: true,
        updatedAt: now,
      },
      {
        id: "cpn-diwali-paused",
        code: "FESTIVE25",
        description: "Seasonal festive flash offer (paused post-season)",
        discountType: "percentage",
        discountValue: 25,
        minOrderValue: 3000,
        maxDiscount: 1000,
        usageLimit: 100,
        usedCount: 100,
        applicableCategory: "All Categories",
        expiresAt: "2026-11-15",
        isActive: false,
        updatedAt: now,
      },
    ],
    bookings: [
      {
        id: "bkg-1",
        orderId: "HMT-4821",
        customerName: "Ananya Verma",
        customerPhone: "+91 98112 44210",
        packageTitle: "Rose Gold Sequin Arch Setup",
        categoryName: "Kids & Milestone Birthdays",
        eventDate: "2026-11-28",
        timeSlot: "5 PM – 7 PM",
        pincode: "110075",
        area: "Dwarka Sector 12",
        totalAmount: 2898,
        couponCode: "",
        paymentStatus: "Paid",
        status: "In Progress",
        assignedStylist: "Vikram & Team A",
        notes: "Add foil digits 28. Call guard at Lotus Gate 2.",
        createdAt: now,
      },
      {
        id: "bkg-2",
        orderId: "HMT-4825",
        customerName: "Rohan & Meera Kapoor",
        customerPhone: "+91 98104 89231",
        packageTitle: "Candlelight Canopy & Rose Suite",
        categoryName: "Romantic Room & Anniversary",
        eventDate: "2026-11-28",
        timeSlot: "8 PM – 10 PM",
        pincode: "122009",
        area: "DLF Phase 4, Gurugram",
        totalAmount: 3498,
        couponCode: "WELCOME15",
        paymentStatus: "Pay After Setup",
        status: "Stylist Assigned",
        assignedStylist: "Sonia & Team C",
        notes: "Surprise setup — enter quietly via service lift.",
        createdAt: now,
      },
      {
        id: "bkg-3",
        orderId: "HMT-4830",
        customerName: "Karan Arora (Velvet Brews)",
        customerPhone: "+91 98711 20394",
        packageTitle: "Grand Store Inauguration Arch & Ribbon",
        categoryName: "Inauguration & Grand Opening",
        eventDate: "2026-11-29",
        timeSlot: "11 AM – 1 PM",
        pincode: "110048",
        area: "Greater Kailash II Market",
        totalAmount: 3999,
        couponCode: "OFFICE20",
        paymentStatus: "Paid",
        status: "Confirmed",
        assignedStylist: "Deepak & Team B",
        notes: "Matte black & champagne gold brand colors.",
        createdAt: now,
      },
      {
        id: "bkg-4",
        orderId: "HMT-4834",
        customerName: "Neha Bhatia",
        customerPhone: "+91 99105 67412",
        packageTitle: "Marigold & Brass Haldi Ring",
        categoryName: "Haldi Ceremony Decor",
        eventDate: "2026-11-30",
        timeSlot: "11 AM – 1 PM",
        pincode: "201301",
        area: "Noida Sector 44",
        totalAmount: 4999,
        couponCode: "HALDI500",
        paymentStatus: "Paid",
        status: "Confirmed",
        assignedStylist: "Pending Dispatch",
        notes: "Terrace lawn space, 10ft clearance confirmed.",
        createdAt: now,
      },
      {
        id: "bkg-5",
        orderId: "HMT-4812",
        customerName: "Priya Nair",
        customerPhone: "+91 98180 55109",
        packageTitle: "Pastel Cloud Welcome Baby",
        categoryName: "Baby Shower & Welcome Baby",
        eventDate: "2026-11-27",
        timeSlot: "2 PM – 4 PM",
        pincode: "110016",
        area: "Hauz Khas Enclave",
        totalAmount: 3199,
        couponCode: "BABY300",
        paymentStatus: "Paid",
        status: "Pickup Pending",
        assignedStylist: "Vikram & Team A",
        notes: "Collect curved ivory arch stand tomorrow at 11 AM.",
        createdAt: now,
      },
      {
        id: "bkg-6",
        orderId: "HMT-4808",
        customerName: "NexaFin HR Desk",
        customerPhone: "+91 98119 77820",
        packageTitle: "Corporate Milestone & Office Achievement Wall",
        categoryName: "Office Achievement & Corporate Milestones",
        eventDate: "2026-11-26",
        timeSlot: "2 PM – 4 PM",
        pincode: "122002",
        area: "Cyber City Tower B, Gurugram",
        totalAmount: 4719,
        couponCode: "OFFICE20",
        paymentStatus: "Paid",
        status: "Completed",
        assignedStylist: "Sonia & Team C",
        notes: "Q4 100Cr milestone celebration — GST invoice sent.",
        createdAt: now,
      },
    ],
    serviceAreas: [
      {
        id: "area-dwarka",
        zoneName: "Dwarka & Southwest Delhi",
        city: "New Delhi",
        pincodes: ["110075", "110077", "110078", "110045"],
        expressSla: "60–90 Min Express",
        deliveryFee: 0,
        isSameDayAvailable: true,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "area-south-delhi",
        zoneName: "South Delhi & Greater Kailash",
        city: "New Delhi",
        pincodes: ["110016", "110017", "110019", "110024", "110048"],
        expressSla: "90 Min Express",
        deliveryFee: 0,
        isSameDayAvailable: true,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "area-gurugram",
        zoneName: "Gurugram (DLF & Golf Course Rd)",
        city: "Gurugram",
        pincodes: ["122001", "122002", "122009", "122011", "122018"],
        expressSla: "90 Min Express",
        deliveryFee: 0,
        isSameDayAvailable: true,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "area-noida",
        zoneName: "Noida & Greater Noida West",
        city: "Noida",
        pincodes: ["201301", "201304", "201305", "201309", "201318"],
        expressSla: "90–120 Min Same-Day",
        deliveryFee: 0,
        isSameDayAvailable: true,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "area-west-delhi",
        zoneName: "West Delhi (Janakpuri & Punjabi Bagh)",
        city: "New Delhi",
        pincodes: ["110015", "110026", "110027", "110058"],
        expressSla: "90 Min Express",
        deliveryFee: 0,
        isSameDayAvailable: true,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "area-faridabad",
        zoneName: "Faridabad & Indirapuram",
        city: "NCR Outer",
        pincodes: ["121001", "121002", "121007", "201014"],
        expressSla: "2-Hour Scheduled",
        deliveryFee: 199,
        isSameDayAvailable: false,
        isActive: true,
        updatedAt: now,
      },
    ],
    addons: [
      {
        id: "addon-foil-digits",
        title: "Foil Age Number Balloons",
        subtitle: "32-inch metallic rose-gold & champagne foil digits",
        price: 399,
        isRented: false,
        requiresCustomInput: "digits",
        stockCount: 140,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "addon-custom-neon",
        title: "Custom Name Neon / Acrylic Board",
        subtitle: "Personalized glowing script name or mirror acrylic cutout",
        price: 599,
        isRented: true,
        requiresCustomInput: "text",
        stockCount: 28,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "addon-rose-tealights",
        title: "Rose Petals & 24 LED Tealight Candles",
        subtitle: "Fresh rose petal floor framing with warm flickering LED candles",
        price: 499,
        isRented: false,
        requiresCustomInput: "none",
        stockCount: 85,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "addon-cake-plinth",
        title: "Fluted Ivory Cake Pedestal Table",
        subtitle: "36-inch matte fluted cylinder plinth for tiered celebration cakes",
        price: 699,
        isRented: true,
        requiresCustomInput: "none",
        stockCount: 16,
        isActive: true,
        updatedAt: now,
      },
      {
        id: "addon-ribbon-kit",
        title: "Velvet Ribbon-Cutting & Brass Scissors Kit",
        subtitle: "2 velvet stanchions, satin ribbon & ceremonial brass scissors",
        price: 799,
        isRented: true,
        requiresCustomInput: "none",
        stockCount: 12,
        isActive: true,
        updatedAt: now,
      },
    ],
    settings: {
      brandName: "Himnts",
      whatsappNumber: "+91 98100 00000",
      supportPhone: "+91 98100 00000",
      conciergeEmail: "concierge@himnts.in",
      studioAddress: "Plot 14, Sector 12 Styling Studio, Dwarka, New Delhi 110075",
      operatingHours: "Open daily · 8:00 AM to 11:00 PM IST",
      announcementEnabled: true,
      announcementText:
        "Same-Day 90-Min Express Setup Available Across Delhi NCR · Use Code WELCOME15",
      sameDayCutoffHours: 3,
      freeRescheduleHours: 6,
      fullRefundHours: 24,
      updatedAt: now,
    },
  };
}

async function readDb() {
  const redis = getRedisClient();
  if (redis) {
    try {
      const stored = await redis.get(REDIS_STORE_KEY);
      if (stored && Array.isArray(stored.categories)) {
        return stored;
      }
    } catch (err) {
      console.warn("[warn] Upstash Redis read failed, falling back to local file:", err.message);
    }
  }

  try {
    const raw = await fs.readFile(LOCAL_FALLBACK_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.categories)) {
      return parsed;
    }
  } catch {
    // Store not created yet
  }
  return null;
}

async function writeDb(db) {
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(REDIS_STORE_KEY, db);
      return "upstash-redis";
    } catch (err) {
      console.warn("[warn] Upstash Redis write failed, writing to local file:", err.message);
    }
  }
  await fs.writeFile(LOCAL_FALLBACK_FILE, JSON.stringify(db, null, 2), "utf8");
  return "server-file";
}

async function ensureDb() {
  const existing = await readDb();
  if (existing) return existing;
  const seeded = createInitialSeed();
  await writeDb(seeded);
  return seeded;
}

function parseCliArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--") continue;
    if (token.startsWith("--")) {
      const stripped = token.slice(2);
      const eqIdx = stripped.indexOf("=");
      if (eqIdx !== -1) {
        flags[stripped.slice(0, eqIdx)] = stripped.slice(eqIdx + 1);
      } else {
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          flags[stripped] = next;
          i += 1;
        } else {
          flags[stripped] = true;
        }
      }
    } else {
      positional.push(token);
    }
  }
  return { positional, flags };
}

function mergeFlagsWithJson(flags) {
  let payload = {};
  if (typeof flags.json === "string" && flags.json.trim()) {
    try {
      const parsed = JSON.parse(flags.json);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("--json must be a JSON object");
      }
      payload = { ...parsed };
    } catch (err) {
      throw new Error(`Invalid --json payload: ${err.message}`);
    }
  }
  for (const [key, value] of Object.entries(flags)) {
    if (key === "json") continue;
    payload[key] = value;
  }
  return payload;
}

function resolveResourceKey(raw) {
  if (!raw) return null;
  return RESOURCE_MAP[String(raw).toLowerCase()] || null;
}

function findItemIndex(list, identifier) {
  const target = String(identifier || "").trim().toLowerCase();
  if (!target) return -1;
  return list.findIndex((item) => {
    const candidates = [item.id, item.slug, item.code, item.orderId]
      .filter(Boolean)
      .map((v) => String(v).toLowerCase());
    return candidates.includes(target);
  });
}

function buildRecord(resourceKey, data, db, existing = null) {
  const now = new Date().toISOString();

  if (resourceKey === "categories") {
    const name = String(data.name ?? existing?.name ?? "").trim();
    if (!name) throw new Error("Category requires --name");
    const group = String(data.group ?? existing?.group ?? "Personal");
    if (!VALID_CATEGORY_GROUPS.includes(group)) {
      throw new Error(`Invalid group. Use one of: ${VALID_CATEGORY_GROUPS.join(", ")}`);
    }
    const slug = slugify(data.slug ?? existing?.slug ?? name) || `cat-${Date.now()}`;
    return {
      id: existing?.id || `cat-${slug}-${crypto.randomBytes(2).toString("hex")}`,
      name,
      slug,
      group,
      description: String(data.description ?? existing?.description ?? "").trim(),
      startingPrice: Math.max(0, Math.round(toNumber(data.startingPrice, existing?.startingPrice ?? 1999))),
      displayOrder: Math.max(1, Math.round(toNumber(data.displayOrder, existing?.displayOrder ?? db.categories.length + 1))),
      isActive: toBoolean(data.isActive, existing?.isActive ?? true),
      isFeatured: toBoolean(data.isFeatured, existing?.isFeatured ?? false),
      updatedAt: now,
    };
  }

  if (resourceKey === "packages") {
    const title = String(data.title ?? existing?.title ?? "").trim();
    if (!title) throw new Error("Package requires --title");
    const categoryId = String(data.categoryId ?? existing?.categoryId ?? db.categories[0]?.id ?? "");
    const matchedCat = db.categories.find((c) => c.id === categoryId || c.slug === categoryId);
    const price = Math.max(1, Math.round(toNumber(data.price, existing?.price ?? 2499)));
    const mrp = Math.max(price, Math.round(toNumber(data.mrp, existing?.mrp ?? Math.round(price * 1.25))));
    const status = String(data.status ?? existing?.status ?? "Active");
    if (!VALID_PACKAGE_STATUSES.includes(status)) {
      throw new Error(`Invalid status. Use one of: ${VALID_PACKAGE_STATUSES.join(", ")}`);
    }
    const slug = slugify(data.slug ?? existing?.slug ?? title) || `pkg-${Date.now()}`;
    const highlights =
      data.highlights !== undefined
        ? toStringArray(data.highlights)
        : existing?.highlights || ["Curated Balloon & Backdrop Setup", "Professional Decorator Included"];
    return {
      id: existing?.id || slug,
      title,
      slug,
      categoryId: matchedCat?.id || categoryId || "cat-birthday",
      categoryName: matchedCat?.name || String(data.categoryName ?? existing?.categoryName ?? "General"),
      price,
      mrp,
      duration: String(data.duration ?? existing?.duration ?? "60–75 mins").trim(),
      spaceRequired: String(data.spaceRequired ?? existing?.spaceRequired ?? "8ft x 8ft wall").trim(),
      highlights,
      description: String(data.description ?? existing?.description ?? "").trim(),
      status,
      isFeatured: toBoolean(data.isFeatured, existing?.isFeatured ?? false),
      sameDayEligible: toBoolean(data.sameDayEligible, existing?.sameDayEligible ?? true),
      updatedAt: now,
    };
  }

  if (resourceKey === "blogs") {
    const title = String(data.title ?? existing?.title ?? "").trim();
    if (!title) throw new Error("Blog post requires --title");
    const status = String(data.status ?? existing?.status ?? "Draft");
    if (!VALID_BLOG_STATUSES.includes(status)) {
      throw new Error(`Invalid status. Use one of: ${VALID_BLOG_STATUSES.join(", ")}`);
    }
    const slug = slugify(data.slug ?? existing?.slug ?? title) || `blog-${Date.now()}`;
    const rawCover = data.coverImageUrl ?? existing?.coverImageUrl ?? "";
    const coverImageUrl = rawCover ? sanitizeSafeUrl(rawCover) : "";
    if (rawCover && !coverImageUrl) {
      throw new Error("coverImageUrl must be a relative path (/...) or http(s):// URL");
    }
    return {
      id: existing?.id || `blog-${crypto.randomBytes(4).toString("hex")}`,
      title,
      slug,
      category: String(data.category ?? existing?.category ?? "Celebrations").trim(),
      author: String(data.author ?? existing?.author ?? "Himnts Editorial").trim(),
      excerpt: String(data.excerpt ?? existing?.excerpt ?? "").trim(),
      content: String(data.content ?? existing?.content ?? "").trim(),
      coverImageUrl,
      seoTitle: String(data.seoTitle ?? existing?.seoTitle ?? `${title} | Himnts`).trim(),
      seoDescription: String(data.seoDescription ?? existing?.seoDescription ?? "").trim(),
      readTime: String(data.readTime ?? existing?.readTime ?? "4 min read").trim(),
      status,
      publishedAt: String(data.publishedAt ?? existing?.publishedAt ?? now.slice(0, 10)).trim(),
      updatedAt: now,
    };
  }

  if (resourceKey === "coupons") {
    const code = String(data.code ?? existing?.code ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (!code || code.length < 3) {
      throw new Error("Coupon requires --code (min 3 alphanumeric chars)");
    }
    const duplicate = db.coupons.find(
      (c) => c.code.toUpperCase() === code && c.id !== existing?.id
    );
    if (duplicate) {
      throw new Error(`Coupon code ${code} already exists`);
    }
    const discountType = String(data.discountType ?? existing?.discountType ?? "percentage");
    if (!["percentage", "flat"].includes(discountType)) {
      throw new Error("discountType must be 'percentage' or 'flat'");
    }
    let discountValue = Math.max(1, Math.round(toNumber(data.discountValue, existing?.discountValue ?? 10)));
    if (discountType === "percentage" && discountValue > 90) {
      throw new Error("Percentage discountValue cannot exceed 90");
    }
    return {
      id: existing?.id || `cpn-${slugify(code)}`,
      code,
      description: String(data.description ?? existing?.description ?? "").trim(),
      discountType,
      discountValue,
      minOrderValue: Math.max(0, Math.round(toNumber(data.minOrderValue, existing?.minOrderValue ?? 1499))),
      maxDiscount: Math.max(
        0,
        Math.round(
          toNumber(
            data.maxDiscount,
            existing?.maxDiscount ?? (discountType === "flat" ? discountValue : 750)
          )
        )
      ),
      usageLimit: Math.max(1, Math.round(toNumber(data.usageLimit, existing?.usageLimit ?? 200))),
      usedCount: Math.max(0, Math.round(toNumber(data.usedCount, existing?.usedCount ?? 0))),
      applicableCategory: String(data.applicableCategory ?? existing?.applicableCategory ?? "All Categories").trim(),
      expiresAt: String(data.expiresAt ?? existing?.expiresAt ?? "2027-03-31").trim(),
      isActive: toBoolean(data.isActive, existing?.isActive ?? true),
      updatedAt: now,
    };
  }

  if (resourceKey === "bookings") {
    const customerName = String(data.customerName ?? existing?.customerName ?? "").trim();
    if (!customerName) throw new Error("Booking requires --customerName");
    const status = String(data.status ?? existing?.status ?? "Confirmed");
    if (!VALID_BOOKING_STATUSES.includes(status)) {
      throw new Error(`Invalid status. Use one of: ${VALID_BOOKING_STATUSES.join(", ")}`);
    }
    const paymentStatus = String(data.paymentStatus ?? existing?.paymentStatus ?? "Pay After Setup");
    if (!VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
      throw new Error(`Invalid paymentStatus. Use one of: ${VALID_PAYMENT_STATUSES.join(", ")}`);
    }
    return {
      id: existing?.id || `bkg-${crypto.randomBytes(4).toString("hex")}`,
      orderId: existing?.orderId || `HMT-${Math.floor(5000 + Math.random() * 4900)}`,
      customerName,
      customerPhone: String(data.customerPhone ?? existing?.customerPhone ?? "").trim(),
      packageTitle: String(data.packageTitle ?? existing?.packageTitle ?? "Custom Decor Setup").trim(),
      categoryName: String(data.categoryName ?? existing?.categoryName ?? "Personal").trim(),
      eventDate: String(data.eventDate ?? existing?.eventDate ?? now.slice(0, 10)).trim(),
      timeSlot: String(data.timeSlot ?? existing?.timeSlot ?? "5 PM – 7 PM").trim(),
      pincode: String(data.pincode ?? existing?.pincode ?? "110075").trim(),
      area: String(data.area ?? existing?.area ?? "Delhi NCR").trim(),
      totalAmount: Math.max(0, Math.round(toNumber(data.totalAmount, existing?.totalAmount ?? 2499))),
      couponCode: String(data.couponCode ?? existing?.couponCode ?? "").trim().toUpperCase(),
      paymentStatus,
      status,
      assignedStylist: String(data.assignedStylist ?? existing?.assignedStylist ?? "Pending Dispatch").trim(),
      notes: String(data.notes ?? existing?.notes ?? "").trim(),
      createdAt: existing?.createdAt || now,
    };
  }

  if (resourceKey === "serviceAreas") {
    const zoneName = String(data.zoneName ?? existing?.zoneName ?? "").trim();
    if (!zoneName) throw new Error("Service area requires --zoneName");
    const pincodes =
      data.pincodes !== undefined
        ? toStringArray(data.pincodes)
        : existing?.pincodes || [];
    return {
      id: existing?.id || `area-${slugify(zoneName)}`,
      zoneName,
      city: String(data.city ?? existing?.city ?? "New Delhi").trim(),
      pincodes,
      expressSla: String(data.expressSla ?? existing?.expressSla ?? "90 Min Express").trim(),
      deliveryFee: Math.max(0, Math.round(toNumber(data.deliveryFee, existing?.deliveryFee ?? 0))),
      isSameDayAvailable: toBoolean(data.isSameDayAvailable, existing?.isSameDayAvailable ?? true),
      isActive: toBoolean(data.isActive, existing?.isActive ?? true),
      updatedAt: now,
    };
  }

  if (resourceKey === "addons") {
    const title = String(data.title ?? existing?.title ?? "").trim();
    if (!title) throw new Error("Add-on requires --title");
    const requiresCustomInput = String(
      data.requiresCustomInput ?? existing?.requiresCustomInput ?? "none"
    );
    if (!VALID_ADDON_INPUTS.includes(requiresCustomInput)) {
      throw new Error(`requiresCustomInput must be one of: ${VALID_ADDON_INPUTS.join(", ")}`);
    }
    return {
      id: existing?.id || `addon-${slugify(title)}`,
      title,
      subtitle: String(data.subtitle ?? existing?.subtitle ?? "").trim(),
      price: Math.max(0, Math.round(toNumber(data.price, existing?.price ?? 499))),
      isRented: toBoolean(data.isRented, existing?.isRented ?? false),
      requiresCustomInput,
      stockCount: Math.max(0, Math.round(toNumber(data.stockCount, existing?.stockCount ?? 25))),
      isActive: toBoolean(data.isActive, existing?.isActive ?? true),
      updatedAt: now,
    };
  }

  throw new Error(`Unsupported resource: ${resourceKey}`);
}

function summarizeRow(resourceKey, item) {
  switch (resourceKey) {
    case "categories":
      return {
        id: item.id,
        name: item.name,
        group: item.group,
        from: `₹${item.startingPrice}`,
        active: item.isActive,
      };
    case "packages":
      return {
        id: item.id,
        title: item.title,
        category: item.categoryName,
        price: `₹${item.price} (MRP ₹${item.mrp})`,
        status: item.status,
      };
    case "blogs":
      return {
        id: item.id,
        title: item.title.slice(0, 44),
        category: item.category,
        status: item.status,
        date: item.publishedAt,
      };
    case "coupons":
      return {
        id: item.id,
        code: item.code,
        discount:
          item.discountType === "percentage"
            ? `${item.discountValue}% (max ₹${item.maxDiscount})`
            : `₹${item.discountValue} flat`,
        minOrder: `₹${item.minOrderValue}`,
        active: item.isActive,
      };
    case "bookings":
      return {
        orderId: item.orderId,
        customer: item.customerName,
        package: item.packageTitle.slice(0, 32),
        date: item.eventDate,
        total: `₹${item.totalAmount}`,
        status: item.status,
      };
    case "serviceAreas":
      return {
        id: item.id,
        zone: item.zoneName,
        city: item.city,
        pincodes: item.pincodes.join(", "),
        sla: item.expressSla,
        active: item.isActive,
      };
    case "addons":
      return {
        id: item.id,
        title: item.title,
        price: `₹${item.price}`,
        rented: item.isRented,
        stock: item.stockCount,
        active: item.isActive,
      };
    default:
      return item;
  }
}

async function cmdSeed(flags) {
  const force = Boolean(flags.force || flags.reset);
  const existing = await readDb();
  const seed = createInitialSeed();

  let db;
  const summary = {
    mode: force ? "reset" : existing ? "merge" : "fresh",
    added: {},
  };

  if (force || !existing) {
    db = {
      ...seed,
      // Preserve existing credential unless explicitly resetting with --reset-auth
      credential: flags["reset-auth"] ? null : existing?.credential || null,
    };
    for (const key of [
      "categories",
      "packages",
      "blogs",
      "coupons",
      "bookings",
      "serviceAreas",
      "addons",
    ]) {
      summary.added[key] = db[key].length;
    }
  } else {
    db = { ...existing };
    for (const key of [
      "categories",
      "packages",
      "blogs",
      "coupons",
      "bookings",
      "serviceAreas",
      "addons",
    ]) {
      const currentList = Array.isArray(db[key]) ? db[key] : [];
      const existingIds = new Set(currentList.map((item) => item.id));
      const toAdd = seed[key].filter((item) => !existingIds.has(item.id));
      db[key] = [...currentList, ...toAdd];
      summary.added[key] = toAdd.length;
    }
    if (!db.settings) {
      db.settings = seed.settings;
    }
  }

  // Optional admin credential seeding (never hardcoded — only when provided via flags or env)
  const adminEmail =
    typeof flags["admin-email"] === "string"
      ? flags["admin-email"].trim().toLowerCase()
      : process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
  const adminPassword =
    typeof flags["admin-password"] === "string"
      ? flags["admin-password"]
      : flags["use-env-passcode"]
        ? process.env.ADMIN_PASSCODE?.trim() || ""
        : "";

  let credentialSeeded = false;
  if (adminPassword) {
    if (adminPassword.length < 8) {
      throw new Error("Admin password must be at least 8 characters long.");
    }
    const emailToStore = adminEmail || db.credential?.email || "admin@himnts.in";
    if (!emailToStore.includes("@")) {
      throw new Error("Admin email must be a valid email address.");
    }
    const { salt, hash } = hashPassword(adminPassword);
    db.credential = {
      email: emailToStore,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    credentialSeeded = true;
  }

  const driver = await writeDb(db);

  console.log(`\n✓ Himnts Admin Seed completed (${summary.mode}) via [${driver}]`);
  if (driver === "server-file") {
    console.log(`  Store path: ${LOCAL_FALLBACK_FILE}`);
  }
  console.table([
    { collection: "categories", total: db.categories.length, seededNow: summary.added.categories },
    { collection: "packages", total: db.packages.length, seededNow: summary.added.packages },
    { collection: "blogs", total: db.blogs.length, seededNow: summary.added.blogs },
    { collection: "coupons", total: db.coupons.length, seededNow: summary.added.coupons },
    { collection: "bookings", total: db.bookings.length, seededNow: summary.added.bookings },
    { collection: "service-areas", total: db.serviceAreas.length, seededNow: summary.added.serviceAreas },
    { collection: "addons", total: db.addons.length, seededNow: summary.added.addons },
  ]);

  if (credentialSeeded) {
    console.log(`✓ Admin credential saved (salted scrypt hash) for: ${db.credential.email}`);
  } else if (process.env.ADMIN_PASSCODE?.trim()) {
    console.log("ℹ ADMIN_PASSCODE environment variable is active for /admin/login.");
  } else if (db.credential) {
    console.log(`ℹ Existing admin account preserved: ${db.credential.email}`);
  } else {
    console.log(
      "ℹ No admin password stored yet. Claim one at /admin/login or run:\n" +
        "  npm run admin:cli -- admin set --email admin@himnts.in --password <min-8-chars>"
    );
  }
}

async function cmdStatus() {
  const db = await ensureDb();
  const driver = getStorageDriver();
  console.log(`\nHimnts Admin Store Status`);
  console.log(`  Driver        : ${driver}${driver === "server-file" ? ` (${LOCAL_FALLBACK_FILE})` : ""}`);
  console.log(
    `  Env Passcode  : ${process.env.ADMIN_PASSCODE?.trim() ? "Configured (overrides local hash)" : "Not set"}`
  );
  console.log(
    `  Stored Admin  : ${db.credential ? `${db.credential.email} (created ${db.credential.createdAt})` : "Not claimed yet"}`
  );
  console.table([
    { resource: "categories", count: db.categories.length },
    { resource: "packages", count: db.packages.length },
    { resource: "blogs", count: db.blogs.length },
    { resource: "coupons", count: db.coupons.length },
    { resource: "bookings", count: db.bookings.length },
    { resource: "service-areas", count: db.serviceAreas.length },
    { resource: "addons", count: db.addons.length },
  ]);
}

async function cmdAdmin(subAction, flags) {
  const db = await ensureDb();
  const action = (subAction || "status").toLowerCase();

  if (action === "status") {
    console.log("\nAdmin Authentication Status:");
    console.log(`  ADMIN_PASSCODE env : ${process.env.ADMIN_PASSCODE?.trim() ? "Active" : "Unset"}`);
    console.log(`  Stored account     : ${db.credential ? db.credential.email : "None (first-run setup open)"}`);
    if (db.credential) {
      console.log(`  Created at         : ${db.credential.createdAt}`);
    }
    return;
  }

  if (action === "set" || action === "create" || action === "update") {
    const email = String(flags.email || db.credential?.email || "admin@himnts.in")
      .trim()
      .toLowerCase();
    const password = String(flags.password || "");
    if (!email.includes("@")) {
      throw new Error("Please pass a valid --email address.");
    }
    if (password.length < 8) {
      throw new Error("Please pass --password with at least 8 characters.");
    }
    const { salt, hash } = hashPassword(password);
    db.credential = {
      email,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    await writeDb(db);
    console.log(`✓ Admin credential updated (salted scrypt hash) for ${email}.`);
    return;
  }

  if (action === "reset" || action === "delete") {
    db.credential = null;
    await writeDb(db);
    console.log("✓ Stored admin credential cleared. First-run setup is open again at /admin/login.");
    return;
  }

  throw new Error(`Unknown admin action "${action}". Use: status | set | reset`);
}

async function cmdList(rawResource) {
  const resourceKey = resolveResourceKey(rawResource);
  if (!resourceKey) {
    throw new Error(
      "Specify a valid resource: categories | packages | blogs | coupons | bookings | service-areas | addons | settings"
    );
  }
  const db = await ensureDb();
  if (resourceKey === "settings") {
    console.log(JSON.stringify(db.settings, null, 2));
    return;
  }
  const list = db[resourceKey] || [];
  console.log(`\n${rawResource} (${list.length} records):`);
  if (list.length === 0) {
    console.log("  (empty)");
    return;
  }
  console.table(list.map((item) => summarizeRow(resourceKey, item)));
}

async function cmdGet(rawResource, identifier) {
  const resourceKey = resolveResourceKey(rawResource);
  if (!resourceKey) {
    throw new Error("Specify a valid resource.");
  }
  const db = await ensureDb();
  if (resourceKey === "settings") {
    console.log(JSON.stringify(db.settings, null, 2));
    return;
  }
  if (!identifier) {
    throw new Error(`Usage: get ${rawResource} <id|slug|code>`);
  }
  const list = db[resourceKey] || [];
  const idx = findItemIndex(list, identifier);
  if (idx === -1) {
    throw new Error(`Record "${identifier}" not found in ${rawResource}.`);
  }
  console.log(JSON.stringify(list[idx], null, 2));
}

async function cmdCreate(rawResource, flags) {
  const resourceKey = resolveResourceKey(rawResource);
  if (!resourceKey || resourceKey === "settings") {
    throw new Error(
      "Create requires a collection: categories | packages | blogs | coupons | bookings | service-areas | addons"
    );
  }
  const db = await ensureDb();
  const payload = mergeFlagsWithJson(flags);
  const record = buildRecord(resourceKey, payload, db, null);
  db[resourceKey] = [record, ...db[resourceKey]];
  await writeDb(db);
  console.log(`✓ Created record in ${rawResource} (id: ${record.id}):`);
  console.log(JSON.stringify(record, null, 2));
}

async function cmdUpdate(rawResource, identifier, flags) {
  const resourceKey = resolveResourceKey(rawResource);
  if (!resourceKey) {
    throw new Error("Specify a valid resource to update.");
  }
  const db = await ensureDb();
  const payload = mergeFlagsWithJson(flags);

  if (resourceKey === "settings") {
    db.settings = {
      ...db.settings,
      ...(payload.brandName !== undefined ? { brandName: String(payload.brandName).trim() } : {}),
      ...(payload.whatsappNumber !== undefined ? { whatsappNumber: String(payload.whatsappNumber).trim() } : {}),
      ...(payload.supportPhone !== undefined ? { supportPhone: String(payload.supportPhone).trim() } : {}),
      ...(payload.conciergeEmail !== undefined ? { conciergeEmail: String(payload.conciergeEmail).trim() } : {}),
      ...(payload.studioAddress !== undefined ? { studioAddress: String(payload.studioAddress).trim() } : {}),
      ...(payload.operatingHours !== undefined ? { operatingHours: String(payload.operatingHours).trim() } : {}),
      ...(payload.announcementEnabled !== undefined
        ? { announcementEnabled: toBoolean(payload.announcementEnabled, db.settings.announcementEnabled) }
        : {}),
      ...(payload.announcementText !== undefined ? { announcementText: String(payload.announcementText).trim() } : {}),
      ...(payload.sameDayCutoffHours !== undefined
        ? { sameDayCutoffHours: Math.max(1, Math.round(toNumber(payload.sameDayCutoffHours, 3))) }
        : {}),
      ...(payload.freeRescheduleHours !== undefined
        ? { freeRescheduleHours: Math.max(1, Math.round(toNumber(payload.freeRescheduleHours, 6))) }
        : {}),
      ...(payload.fullRefundHours !== undefined
        ? { fullRefundHours: Math.max(1, Math.round(toNumber(payload.fullRefundHours, 24))) }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    await writeDb(db);
    console.log("✓ Updated site settings:");
    console.log(JSON.stringify(db.settings, null, 2));
    return;
  }

  if (!identifier) {
    throw new Error(`Usage: update ${rawResource} <id|slug|code> --field value`);
  }
  const list = db[resourceKey] || [];
  const idx = findItemIndex(list, identifier);
  if (idx === -1) {
    throw new Error(`Record "${identifier}" not found in ${rawResource}.`);
  }
  const updated = buildRecord(resourceKey, payload, db, list[idx]);
  list[idx] = updated;
  await writeDb(db);
  console.log(`✓ Updated record in ${rawResource} (id: ${updated.id}):`);
  console.log(JSON.stringify(updated, null, 2));
}

async function cmdDelete(rawResource, identifier) {
  const resourceKey = resolveResourceKey(rawResource);
  if (!resourceKey || resourceKey === "settings") {
    throw new Error("Delete requires a collection and record identifier.");
  }
  if (!identifier) {
    throw new Error(`Usage: delete ${rawResource} <id|slug|code>`);
  }
  const db = await ensureDb();
  const list = db[resourceKey] || [];
  const idx = findItemIndex(list, identifier);
  if (idx === -1) {
    throw new Error(`Record "${identifier}" not found in ${rawResource}.`);
  }
  const [removed] = list.splice(idx, 1);
  await writeDb(db);
  console.log(`✓ Deleted record from ${rawResource}: ${removed.id}`);
}

function printHelp() {
  console.log(`
Himnts Admin Terminal Seed & CRUD CLI
=====================================

Seeding & Status:
  npm run admin:seed                                           Seed missing default data (safe merge)
  npm run admin:seed -- --force                                Reset all collections to fresh seed data
  npm run admin:seed -- --admin-email a@b.com --admin-password <8+ chars>
  npm run admin:cli -- status                                  Show storage driver, auth status & counts

Admin Account CRUD:
  npm run admin:cli -- admin status
  npm run admin:cli -- admin set --email admin@himnts.in --password <8+ chars>
  npm run admin:cli -- admin reset

Resource CRUD (categories | packages | blogs | coupons | bookings | service-areas | addons | settings):
  npm run admin:cli -- list categories
  npm run admin:cli -- get packages rose-gold-sequin-arch
  npm run admin:cli -- create categories --name "Housewarming & Griha Pravesh" --group Festive --startingPrice 3499
  npm run admin:cli -- create packages --title "Royal Haldi Ring" --categoryId cat-wedding-haldi --price 5999 --mrp 7499
  npm run admin:cli -- create coupons --code LAUNCH20 --discountType percentage --discountValue 20 --minOrderValue 2000
  npm run admin:cli -- create blogs --title "Inauguration Checklist" --category Corporate --status Published
  npm run admin:cli -- update packages rose-gold-sequin-arch --price 2299 --status Active
  npm run admin:cli -- update settings --announcementEnabled true --sameDayCutoffHours 4
  npm run admin:cli -- delete coupons LAUNCH20

Tip: Pass --json '{...}' to create/update with full structured fields, or run "npm run admin:cli" in a terminal for the interactive menu.
`);
}

async function runInteractiveMenu() {
  const rl = readline.createInterface({ input, output });
  try {
    console.log("\n=== Himnts Admin Terminal CRUD & Seeder ===");
    let running = true;
    while (running) {
      console.log(`
Choose an action:
  1) Show store status & counts
  2) Seed default data (safe merge)
  3) Reset & re-seed all collections (--force)
  4) Set / update admin login password
  5) List a collection
  6) Create a record
  7) Update a record
  8) Delete a record
  0) Exit
`);
      const choice = (await rl.question("Select option [0-8]: ")).trim();
      try {
        if (choice === "0") {
          running = false;
        } else if (choice === "1") {
          await cmdStatus();
        } else if (choice === "2") {
          await cmdSeed({});
        } else if (choice === "3") {
          const confirm = (await rl.question("Reset all collections to default seed? (yes/no): ")).trim().toLowerCase();
          if (confirm === "yes") await cmdSeed({ force: true });
        } else if (choice === "4") {
          const email = (await rl.question("Admin email [admin@himnts.in]: ")).trim() || "admin@himnts.in";
          const password = (await rl.question("New password (min 8 chars): ")).trim();
          await cmdAdmin("set", { email, password });
        } else if (choice === "5") {
          const res = (
            await rl.question("Resource (categories/packages/blogs/coupons/bookings/service-areas/addons/settings): ")
          ).trim();
          await cmdList(res);
        } else if (choice === "6") {
          const res = (
            await rl.question("Collection (categories/packages/blogs/coupons/bookings/service-areas/addons): ")
          ).trim();
          const jsonRaw = (await rl.question('JSON payload (e.g. {"name":"Griha Pravesh","group":"Festive"}): ')).trim();
          await cmdCreate(res, { json: jsonRaw });
        } else if (choice === "7") {
          const res = (
            await rl.question("Resource (categories/packages/blogs/coupons/bookings/service-areas/addons/settings): ")
          ).trim();
          const id = res === "settings" ? "" : (await rl.question("Record id, slug, or code: ")).trim();
          const jsonRaw = (await rl.question('JSON fields to update (e.g. {"price":2299}): ')).trim();
          await cmdUpdate(res, id, { json: jsonRaw });
        } else if (choice === "8") {
          const res = (
            await rl.question("Collection (categories/packages/blogs/coupons/bookings/service-areas/addons): ")
          ).trim();
          const id = (await rl.question("Record id, slug, or code to delete: ")).trim();
          await cmdDelete(res, id);
        } else {
          console.log("Invalid selection.");
        }
      } catch (err) {
        console.error(`✗ ${err.message}`);
      }
    }
  } finally {
    rl.close();
  }
}

async function main() {
  await loadEnvFiles();
  const { positional, flags } = parseCliArgs(process.argv.slice(2));
  const [command, arg1, arg2] = positional;

  if (!command) {
    if (process.stdin.isTTY) {
      await runInteractiveMenu();
      return;
    }
    printHelp();
    return;
  }

  switch (command.toLowerCase()) {
    case "help":
    case "-h":
    case "--help":
      printHelp();
      break;
    case "seed":
      await cmdSeed(flags);
      break;
    case "status":
    case "stats":
      await cmdStatus();
      break;
    case "admin":
      await cmdAdmin(arg1, flags);
      break;
    case "list":
    case "ls":
      await cmdList(arg1);
      break;
    case "get":
    case "read":
    case "show":
      await cmdGet(arg1, arg2);
      break;
    case "create":
    case "add":
      await cmdCreate(arg1, flags);
      break;
    case "update":
    case "edit":
      await cmdUpdate(arg1, arg2, flags);
      break;
    case "delete":
    case "rm":
    case "remove":
      await cmdDelete(arg1, arg2);
      break;
    default:
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(`✗ Error: ${err.message}`);
  process.exitCode = 1;
});
