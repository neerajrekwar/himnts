import type { StaticImageData } from "next/image";

import heroBalloonArch from "@/src/assets/images/hero_balloon_arch_1795902314396.jpg";
import occasionBirthdayLuxe from "@/src/assets/images/occasion_birthday_luxe_1795902315549.jpg";
import occasionRomanticAnniversary from "@/src/assets/images/occasion_romantic_anniversary_1795902316154.jpg";
import occasionBabyShower from "@/src/assets/images/occasion_baby_shower_1795902316823.jpg";
import occasionHaldiFestive from "@/src/assets/images/occasion_haldi_festive_1795902319544.jpg";
import occasionCustomNeon from "@/src/assets/images/occasion_custom_neon_1795902320469.jpg";

export type OccasionFilter =
  | "All"
  | "Birthday"
  | "Anniversary"
  | "Welcome Baby"
  | "Proposal"
  | "Festive"
  | "Custom";

export type BudgetRange = "all" | "under-2000" | "2000-5000" | "luxury-5000";

export interface BentoOccasion {
  id: string;
  title: string;
  badge?: string;
  priceTag?: string;
  subtitle?: string;
  ctaLabel?: string;
  occasionFilter: OccasionFilter;
  wide: boolean;
  image: StaticImageData;
  imageAlt: string;
}

export interface DecorPackage {
  id: string;
  title: string;
  occasion: Exclude<OccasionFilter, "All">;
  duration: string;
  price: number;
  mrp: number;
  highlights: [string, string, string];
  image: StaticImageData | string;
  imageAlt: string;
}

export interface BookingAddon {
  id: string;
  label: string;
  price: number;
}

export interface TestimonialItem {
  id: string;
  name: string;
  neighborhood: string;
  occasion: string;
  rating: number;
  quote: string;
  image: StaticImageData;
  imageAlt: string;
}

export interface TrackedOrder {
  id: string;
  packageTitle: string;
  customerName: string;
  area: string;
  date: string;
  slot: string;
  total: number;
  statusStep: 1 | 2 | 3 | 4;
}

export const HERO_IMAGE = {
  src: heroBalloonArch,
  alt: "Luxury obsidian, champagne gold, and blush organic balloon arch with glowing fairy curtain inside a modern apartment living room",
};

export const CITIES = [
  "Delhi NCR",
  "Dwarka",
  "South Delhi",
  "Gurugram",
  "Noida",
  "Faridabad",
] as const;

export const HERO_OCCASIONS: Exclude<OccasionFilter, "All" | "Custom">[] = [
  "Birthday",
  "Anniversary",
  "Welcome Baby",
  "Proposal",
  "Festive",
];

export const BUDGET_OPTIONS: { value: BudgetRange; label: string }[] = [
  { value: "all", label: "Any Budget" },
  { value: "under-2000", label: "Under ₹2,000" },
  { value: "2000-5000", label: "₹2,000–₹5,000" },
  { value: "luxury-5000", label: "Luxury ₹5,000+" },
];

export const BENTO_OCCASIONS: BentoOccasion[] = [
  {
    id: "kids-milestone-birthdays",
    title: "Kids & Milestone Birthdays",
    badge: "MOST POPULAR",
    priceTag: "From ₹1,799",
    occasionFilter: "Birthday",
    wide: false,
    image: occasionBirthdayLuxe,
    imageAlt:
      "Rose-gold sequin shimmer wall framed with champagne and blush chrome balloon garland and warm Happy Birthday neon sign",
  },
  {
    id: "romantic-room-anniversary",
    title: "Romantic Room & Anniversary",
    badge: "CANDLELIGHT & ROSE",
    priceTag: "From ₹2,499",
    occasionFilter: "Anniversary",
    wide: false,
    image: occasionRomanticAnniversary,
    imageAlt:
      "Candlelit luxury bedroom anniversary setup with warm fairy light canopy, rose petals, and champagne ceiling balloons",
  },
  {
    id: "welcome-baby-shower",
    title: "Welcome Baby & Baby Shower",
    badge: "PASTEL THEMES",
    priceTag: "From ₹2,999",
    occasionFilter: "Welcome Baby",
    wide: false,
    image: occasionBabyShower,
    imageAlt:
      "Pastel ivory and champagne organic balloon arch framing a curved cream Welcome Baby backdrop",
  },
  {
    id: "haldi-mehendi-festive",
    title: "Haldi, Mehendi & Intimate Home Functions",
    subtitle: "Marigold drapes, floral rings & brass accents",
    ctaLabel: "Browse Festive",
    occasionFilter: "Festive",
    wide: true,
    image: occasionHaldiFestive,
    imageAlt:
      "Intimate Indian Haldi and Mehendi home celebration backdrop with marigold garlands, brass floral ring, and warm ivory drapes",
  },
  {
    id: "custom-neon-backdrop",
    title: "Custom Neon & Backdrop Studio",
    subtitle: "Personalized name boards, shimmer walls & marquees",
    ctaLabel: "Customize Yours",
    occasionFilter: "Custom",
    wide: true,
    image: occasionCustomNeon,
    imageAlt:
      "Bespoke champagne gold shimmer wall with glowing custom script neon sign and sculpted charcoal-gold balloon clusters",
  },
];

export const TRENDING_PACKAGES: DecorPackage[] = [
  {
    id: "rose-gold-sequin-arch",
    title: "Rose Gold Sequin Arch",
    occasion: "Birthday",
    duration: "60 mins",
    price: 2499,
    mrp: 3200,
    highlights: [
      "150 Chrome Balloons + Happy Birthday Neon",
      "6x6 ft Rose-Gold Shimmer Sequin Wall",
      "Zero-Damage Wall Tape & Clean Dismantle",
    ],
    image: occasionBirthdayLuxe,
    imageAlt: "Rose Gold Sequin Arch birthday decoration setup",
  },
  {
    id: "candlelight-canopy-suite",
    title: "Candlelight Canopy & Rose Suite",
    occasion: "Anniversary",
    duration: "75 mins",
    price: 2999,
    mrp: 3999,
    highlights: [
      "Warm Fairy Curtain + 24 LED Pillar Candles",
      "Fresh Rose-Coral Petal Bed & Pathway",
      "30 Champagne Ceiling Balloons with Ribbons",
    ],
    image: occasionRomanticAnniversary,
    imageAlt: "Candlelight Canopy and Rose Suite romantic room setup",
  },
  {
    id: "pastel-cloud-welcome-baby",
    title: "Pastel Cloud Welcome Baby",
    occasion: "Welcome Baby",
    duration: "90 mins",
    price: 3499,
    mrp: 4500,
    highlights: [
      "Curved Ivory Ribbed Arch + Name Vinyl",
      "180 Ivory, Blush & Champagne Balloons",
      "Botanical Pampas Accents & Soft Uplights",
    ],
    image: occasionBabyShower,
    imageAlt: "Pastel Cloud Welcome Baby home celebration backdrop",
  },
  {
    id: "marigold-brass-haldi-ring",
    title: "Marigold & Brass Haldi Ring",
    occasion: "Festive",
    duration: "90 mins",
    price: 5499,
    mrp: 6999,
    highlights: [
      "7 ft Brushed Brass Ring with Fresh Marigolds",
      "Ivory Drape Backdrop + Warm Fairy Lights",
      "2 Brass Urlis with Floating Rose Petals",
    ],
    image: occasionHaldiFestive,
    imageAlt: "Marigold and Brass Haldi Ring intimate festive home setup",
  },
  {
    id: "midnight-champagne-express",
    title: "Midnight Champagne Balloon Arch",
    occasion: "Birthday",
    duration: "60 mins",
    price: 1799,
    mrp: 2400,
    highlights: [
      "120 Matte Obsidian & Gold Chrome Balloons",
      "Warm Curtain Lights + Foil Age Numbers",
      "90-Min Same-Day Express Arrival in NCR",
    ],
    image: heroBalloonArch,
    imageAlt: "Midnight Champagne Balloon Arch living room setup",
  },
  {
    id: "golden-hour-neon-studio",
    title: "Golden Hour Shimmer & Neon Studio",
    occasion: "Custom",
    duration: "90 mins",
    price: 6499,
    mrp: 7999,
    highlights: [
      "8x8 ft Gold Metallic Shimmer Sequin Wall",
      "Custom Personalized Warm Script Neon Sign",
      "2 Acrylic Cake Plinths + Sculpted Clusters",
    ],
    image: occasionCustomNeon,
    imageAlt: "Golden Hour Shimmer and Custom Neon Studio backdrop",
  },
  {
    id: "starlight-proposal-suite",
    title: "Starlight Marry Me Proposal",
    occasion: "Proposal",
    duration: "75 mins",
    price: 4499,
    mrp: 5600,
    highlights: [
      "Warm LED Marquee Letters + Fairy Canopy",
      "Glass Hurricane Candles & Rose Petal Trail",
      "Champagne Chrome Clusters & Table Styling",
    ],
    image: occasionRomanticAnniversary,
    imageAlt: "Starlight Marry Me Proposal room decoration",
  },
  {
    id: "petite-blush-welcome-corner",
    title: "Petite Pastel Milestone Corner",
    occasion: "Welcome Baby",
    duration: "45 mins",
    price: 1899,
    mrp: 2500,
    highlights: [
      "100 Pastel Blush & Pearl Chrome Balloons",
      "Warm Fairy Backdrop + Baby Banner",
      "Compact Footprint Ideal for Apartments",
    ],
    image: occasionBabyShower,
    imageAlt: "Petite Pastel Milestone Corner home decoration",
  },
];

export const BOOKING_ADDONS: BookingAddon[] = [
  { id: "foil-numbers", label: "32-inch Foil Number Balloons", price: 349 },
  { id: "custom-neon", label: "Custom Name Warm Neon Sign", price: 899 },
  { id: "fresh-roses", label: "Fresh Rose Bouquet & Extra Petals", price: 599 },
  { id: "cake-plinth", label: "Fluted Cake Pedestal Table", price: 699 },
];

export const ARRIVAL_SLOTS = [
  "10:00 AM – 12:00 PM",
  "12:00 PM – 02:00 PM",
  "02:00 PM – 04:00 PM",
  "04:00 PM – 06:00 PM",
  "06:00 PM – 08:00 PM",
  "08:00 PM – 10:00 PM",
] as const;

export const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Pick Your Theme & Slot",
    description:
      "Choose from 200+ vetted designs and lock your date & 2-hour arrival window.",
  },
  {
    number: "02",
    title: "Personalize Add-Ons",
    description:
      "Add foil numbers, custom neon signs, fresh flowers, or a cake table.",
  },
  {
    number: "03",
    title: "Sit Back While We Style",
    description:
      "Our verified decorators arrive with all materials and transform your space cleanly.",
  },
] as const;

export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "rev-1",
    name: "Ananya Verma",
    neighborhood: "Dwarka Sector 12",
    occasion: "30th Birthday",
    rating: 5,
    quote:
      "Booked at 2 PM for an 8 PM surprise. The stylist arrived right on time, matched our living room lighting, and left zero tape marks on the paint.",
    image: occasionBirthdayLuxe,
    imageAlt: "Finished 30th birthday rose-gold balloon arch in Dwarka Sector 12",
  },
  {
    id: "rev-2",
    name: "Rohan & Meera Kapoor",
    neighborhood: "DLF Phase 4, Gurugram",
    occasion: "5th Anniversary",
    rating: 5,
    quote:
      "Everything looked identical to the preview photo—real rose petals, warm glass hurricane candles, and the champagne ceiling balloons held for three days.",
    image: occasionRomanticAnniversary,
    imageAlt: "Finished romantic candlelight anniversary setup in Gurugram",
  },
  {
    id: "rev-3",
    name: "Priya Nair",
    neighborhood: "Greater Kailash II",
    occasion: "Welcome Baby",
    rating: 5,
    quote:
      "We wanted something refined instead of loud cartoon balloons. Himnts styled our welcome-home arch in 75 minutes with exact ivory and blush tones.",
    image: occasionBabyShower,
    imageAlt: "Finished pastel Welcome Baby home setup in Greater Kailash II",
  },
];

export const INITIAL_TRACKED_ORDERS: Record<string, TrackedOrder> = {
  "HMT-4821": {
    id: "HMT-4821",
    packageTitle: "Rose Gold Sequin Arch",
    customerName: "Ananya Verma",
    area: "Dwarka Sector 12, 110075",
    date: "Today",
    slot: "04:00 PM – 06:00 PM",
    total: 2848,
    statusStep: 3,
  },
};

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export type SwissFilterTab =
  | "ALL"
  | "UNDER_2000"
  | "EXPRESS_90"
  | "CANDLELIGHT"
  | "CUSTOM_NEON";

export type SwissOccasionKey =
  | "BIRTHDAY"
  | "ANNIVERSARY"
  | "WELCOME BABY"
  | "PROPOSAL"
  | "FESTIVE"
  | "CUSTOM";

export type SwissBudgetTier = "ALL" | "UNDER_2000" | "2000_4999" | "5000_PLUS";

export interface SwissSetupSpec {
  id: string;
  packageSlug: string;
  sku: string;
  setupTime: string;
  photoTag: string;
  title: string;
  occasion: SwissOccasionKey;
  specs: [string, string, string, string];
  price: number;
  mrp: number;
  isExpress90: boolean;
  isCandlelight: boolean;
  isCustomNeon: boolean;
  image: StaticImageData | string;
  imageAlt: string;
}

export const SWISS_CATALOG: SwissSetupSpec[] = [
  {
    id: "swiss-104",
    packageSlug: "rose-gold-sequin-arch",
    sku: "HMT-104",
    setupTime: "60 MIN",
    photoTag: "150 BALLOONS + NEON",
    title: "ROSE GOLD CHROME ARCH",
    occasion: "BIRTHDAY",
    specs: [
      "150 Metallic Balloons",
      "Happy Birthday Neon",
      "Wall-Safe Tape",
      "1 Decorator Included",
    ],
    price: 2499,
    mrp: 3200,
    isExpress90: true,
    isCandlelight: false,
    isCustomNeon: true,
    image: occasionBirthdayLuxe,
    imageAlt: "Rose Gold Chrome Arch birthday installation with sequin shimmer wall and warm neon",
  },
  {
    id: "swiss-108",
    packageSlug: "midnight-champagne-express",
    sku: "HMT-108",
    setupTime: "45 MIN",
    photoTag: "120 CHROME + FOIL",
    title: "OBSIDIAN CHAMPAGNE ARCH",
    occasion: "BIRTHDAY",
    specs: [
      "120 Chrome Balloons",
      "Warm Curtain Lights",
      "32-In Foil Age Digits",
      "90-Min Express Crew",
    ],
    price: 1799,
    mrp: 2400,
    isExpress90: true,
    isCandlelight: false,
    isCustomNeon: false,
    image: heroBalloonArch,
    imageAlt: "Obsidian and champagne gold organic balloon arch setup inside apartment living room",
  },
  {
    id: "swiss-201",
    packageSlug: "candlelight-canopy-suite",
    sku: "HMT-201",
    setupTime: "75 MIN",
    photoTag: "24 CANDLES + PETALS",
    title: "CANDLELIGHT CANOPY SUITE",
    occasion: "ANNIVERSARY",
    specs: [
      "Warm Fairy Canopy",
      "24 LED Pillar Candles",
      "Fresh Rose Petals",
      "30 Ceiling Balloons",
    ],
    price: 2999,
    mrp: 3999,
    isExpress90: true,
    isCandlelight: true,
    isCustomNeon: false,
    image: occasionRomanticAnniversary,
    imageAlt: "Romantic candlelight canopy bedroom setup with rose petals and champagne balloons",
  },
  {
    id: "swiss-305",
    packageSlug: "pastel-cloud-welcome-baby",
    sku: "HMT-305",
    setupTime: "90 MIN",
    photoTag: "180 PASTEL + ARCH",
    title: "PASTEL CLOUD WELCOME BABY",
    occasion: "WELCOME BABY",
    specs: [
      "180 Ivory & Blush",
      "Curved Ribbed Arch",
      "Custom Name Vinyl",
      "Botanical Pampas",
    ],
    price: 3499,
    mrp: 4500,
    isExpress90: true,
    isCandlelight: false,
    isCustomNeon: false,
    image: occasionBabyShower,
    imageAlt: "Pastel ivory and blush balloon arch framing a curved cream Welcome Baby backdrop",
  },
  {
    id: "swiss-309",
    packageSlug: "petite-blush-welcome-corner",
    sku: "HMT-309",
    setupTime: "45 MIN",
    photoTag: "100 PASTEL BALLOONS",
    title: "PETITE PASTEL MILESTONE",
    occasion: "WELCOME BABY",
    specs: [
      "100 Pastel Balloons",
      "Warm LED Curtain",
      "Compact 6ft Footprint",
      "Residue-Free Tape",
    ],
    price: 1899,
    mrp: 2500,
    isExpress90: true,
    isCandlelight: false,
    isCustomNeon: false,
    image: occasionBabyShower,
    imageAlt: "Compact pastel blush and ivory home celebration corner setup",
  },
  {
    id: "swiss-402",
    packageSlug: "marigold-brass-haldi-ring",
    sku: "HMT-402",
    setupTime: "90 MIN",
    photoTag: "7FT BRASS RING + FLORAL",
    title: "MARIGOLD BRASS HALDI RING",
    occasion: "FESTIVE",
    specs: [
      "7ft Brushed Brass Ring",
      "Fresh Marigold Drapes",
      "Ivory Sheer Backdrop",
      "2 Brass Petal Urlis",
    ],
    price: 5499,
    mrp: 6999,
    isExpress90: false,
    isCandlelight: true,
    isCustomNeon: false,
    image: occasionHaldiFestive,
    imageAlt: "Intimate home Haldi backdrop with fresh marigold garlands and brushed brass ring",
  },
  {
    id: "swiss-501",
    packageSlug: "golden-hour-neon-studio",
    sku: "HMT-501",
    setupTime: "90 MIN",
    photoTag: "8X8 SHIMMER + NEON",
    title: "GOLDEN HOUR NEON STUDIO",
    occasion: "CUSTOM",
    specs: [
      "8x8ft Sequin Wall",
      "Custom Script Neon",
      "2 Acrylic Cake Plinths",
      "2 Stylists Included",
    ],
    price: 6499,
    mrp: 7999,
    isExpress90: false,
    isCandlelight: false,
    isCustomNeon: true,
    image: occasionCustomNeon,
    imageAlt: "Gold metallic shimmer sequin wall with custom script neon sign and acrylic plinths",
  },
  {
    id: "swiss-603",
    packageSlug: "starlight-proposal-suite",
    sku: "HMT-603",
    setupTime: "75 MIN",
    photoTag: "MARRY ME MARQUEE",
    title: "STARLIGHT PROPOSAL SUITE",
    occasion: "PROPOSAL",
    specs: [
      "LED Marquee Letters",
      "Hurricane Candles",
      "Rose Petal Pathway",
      "Champagne Clusters",
    ],
    price: 4499,
    mrp: 5600,
    isExpress90: true,
    isCandlelight: true,
    isCustomNeon: true,
    image: occasionRomanticAnniversary,
    imageAlt: "Candlelit Marry Me proposal room setup with glowing marquee letters and rose petals",
  },
  {
    id: "swiss-112",
    packageSlug: "rose-gold-sequin-arch",
    sku: "HMT-112",
    setupTime: "45 MIN",
    photoTag: "100 CHROME + CURTAIN",
    title: "EXPRESS STUDIO BIRTHDAY",
    occasion: "BIRTHDAY",
    specs: [
      "100 Chrome Balloons",
      "LED Fairy Curtain",
      "Foil Happy Birthday",
      "Zero Wall Damage",
    ],
    price: 1699,
    mrp: 2200,
    isExpress90: true,
    isCandlelight: false,
    isCustomNeon: false,
    image: heroBalloonArch,
    imageAlt: "Fast 45-minute studio birthday balloon garland and warm LED curtain setup",
  },
];

