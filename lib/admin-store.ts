import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { Redis } from "@upstash/redis";

import type {
  AdminDatabaseSchema,
  AdminOverviewPayload,
  CategoryGroup,
} from "@/lib/admin-types";

const REDIS_STORE_KEY = "himnts:admin:cms:v1";
const LOCAL_FALLBACK_FILE = path.join(os.tmpdir(), "himnts-admin-store.json");

declare global {
  var __himntsAdminDbCache: AdminDatabaseSchema | undefined;
  var __himntsAdminDbMtimeMs: number | undefined;
}

function getRedisClient(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function getStorageDriver(): "upstash-redis" | "server-file" {
  return getRedisClient() ? "upstash-redis" : "server-file";
}

function createInitialSeed(): AdminDatabaseSchema {
  const now = new Date().toISOString();
  return {
    credential: null,
    accounts: [],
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

function normalizeAdminDb(db: AdminDatabaseSchema): AdminDatabaseSchema {
  const accounts = Array.isArray(db.accounts) ? [...db.accounts] : [];

  // Seamlessly migrate any legacy single admin credential into accounts[]
  if (db.credential && db.credential.email && db.credential.hash && db.credential.salt) {
    const legacyEmail = db.credential.email.trim().toLowerCase();
    const alreadyPresent = accounts.some(
      (acc) => acc.email.toLowerCase() === legacyEmail && acc.role === "admin"
    );
    if (!alreadyPresent) {
      accounts.unshift({
        id: "acc-admin-primary",
        email: legacyEmail,
        name: "Himnts Admin",
        role: "admin",
        phone: "",
        crewName: "",
        isActive: true,
        salt: db.credential.salt,
        hash: db.credential.hash,
        createdAt: db.credential.createdAt || new Date().toISOString(),
        updatedAt: db.credential.createdAt || new Date().toISOString(),
      });
    }
  }

  return {
    ...db,
    credential: db.credential ?? null,
    accounts,
  };
}

export async function readAdminDb(): Promise<AdminDatabaseSchema> {
  const redis = getRedisClient();
  if (redis) {
    try {
      const stored = await redis.get<AdminDatabaseSchema>(REDIS_STORE_KEY);
      if (stored && Array.isArray(stored.categories)) {
        const normalized = normalizeAdminDb(stored);
        globalThis.__himntsAdminDbCache = normalized;
        return normalized;
      }
      const seeded = createInitialSeed();
      await redis.set(REDIS_STORE_KEY, seeded);
      globalThis.__himntsAdminDbCache = seeded;
      return seeded;
    } catch {
      // Fall through to local fallback if Redis credentials fail
    }
  }

  try {
    const stat = await fs.stat(LOCAL_FALLBACK_FILE);
    if (
      globalThis.__himntsAdminDbCache &&
      globalThis.__himntsAdminDbMtimeMs === stat.mtimeMs
    ) {
      return globalThis.__himntsAdminDbCache;
    }
    const raw = await fs.readFile(LOCAL_FALLBACK_FILE, "utf8");
    const parsed = JSON.parse(raw) as AdminDatabaseSchema;
    if (parsed && Array.isArray(parsed.categories)) {
      const normalized = normalizeAdminDb(parsed);
      globalThis.__himntsAdminDbCache = normalized;
      globalThis.__himntsAdminDbMtimeMs = stat.mtimeMs;
      return normalized;
    }
  } catch {
    if (globalThis.__himntsAdminDbCache) {
      return globalThis.__himntsAdminDbCache;
    }
    // First boot — create initial seed
  }

  const seeded = createInitialSeed();
  await writeAdminDb(seeded);
  return seeded;
}

export async function writeAdminDb(db: AdminDatabaseSchema): Promise<void> {
  globalThis.__himntsAdminDbCache = db;
  const redis = getRedisClient();
  if (redis) {
    try {
      await redis.set(REDIS_STORE_KEY, db);
      return;
    } catch {
      // Fall through to file persistence
    }
  }
  await fs.writeFile(LOCAL_FALLBACK_FILE, JSON.stringify(db, null, 2), "utf8");
  try {
    const stat = await fs.stat(LOCAL_FALLBACK_FILE);
    globalThis.__himntsAdminDbMtimeMs = stat.mtimeMs;
  } catch {
    globalThis.__himntsAdminDbMtimeMs = undefined;
  }
}

export async function buildAdminOverview(): Promise<AdminOverviewPayload> {
  const db = await readAdminDb();

  const totalRevenue = db.bookings
    .filter((b) => b.status !== "Cancelled" && b.paymentStatus !== "Refunded")
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const activeBookings = db.bookings.filter(
    (b) =>
      b.status === "Confirmed" ||
      b.status === "Stylist Assigned" ||
      b.status === "In Progress" ||
      b.status === "Pickup Pending"
  ).length;

  const completedBookings = db.bookings.filter(
    (b) => b.status === "Completed"
  ).length;

  const groups: CategoryGroup[] = [
    "Wedding",
    "Personal",
    "Corporate",
    "Festive",
    "Custom",
  ];

  const categorySummary = groups.map((group) => {
    const cats = db.categories.filter((c) => c.group === group);
    const catIds = new Set(cats.map((c) => c.id));
    const pkgCount = db.packages.filter((p) => catIds.has(p.categoryId)).length;
    return {
      group,
      categoryCount: cats.length,
      packageCount: pkgCount,
    };
  });

  return {
    metrics: {
      totalRevenue,
      activeBookings,
      completedBookings,
      publishedPackages: db.packages.filter((p) => p.status === "Active").length,
      totalCategories: db.categories.length,
      publishedBlogs: db.blogs.filter((b) => b.status === "Published").length,
      activeCoupons: db.coupons.filter((c) => c.isActive).length,
      activeServiceAreas: db.serviceAreas.filter((s) => s.isActive).length,
    },
    recentBookings: db.bookings.slice(0, 6),
    categorySummary,
    storageDriver: getStorageDriver(),
  };
}
