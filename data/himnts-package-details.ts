import type { StaticImageData } from "next/image";

import occasionBirthdayLuxe from "@/src/assets/images/occasion_birthday_luxe_1795902315549.jpg";
import occasionRomanticAnniversary from "@/src/assets/images/occasion_romantic_anniversary_1795902316154.jpg";
import occasionBabyShower from "@/src/assets/images/occasion_baby_shower_1795902316823.jpg";
import occasionHaldiFestive from "@/src/assets/images/occasion_haldi_festive_1795902319544.jpg";
import occasionCustomNeon from "@/src/assets/images/occasion_custom_neon_1795902320469.jpg";
import heroBalloonArch from "@/src/assets/images/hero_balloon_arch_1795902314396.jpg";

import pdpRoseGoldAngle from "@/src/assets/images/pdp_rose_gold_angle_1795903529672.jpg";
import pdpRoseGoldEvening from "@/src/assets/images/pdp_rose_gold_evening_1795903531616.jpg";
import pdpAddonFoilNumbers from "@/src/assets/images/pdp_addon_foil_numbers_1795903531334.jpg";
import pdpCustomerPhoto1 from "@/src/assets/images/pdp_customer_photo_1_1795903532233.jpg";
import pdpCustomerPhoto2 from "@/src/assets/images/pdp_customer_photo_2_1795903532670.jpg";
import pdpCustomerPhoto3 from "@/src/assets/images/pdp_customer_photo_3_1795903532585.jpg";

import { TRENDING_PACKAGES, type DecorPackage } from "@/data/himnts-catalog";

export interface GalleryImage {
  id: string;
  src: StaticImageData | string;
  alt: string;
  caption: string;
}

export interface CustomerPhoto {
  id: string;
  src: StaticImageData;
  alt: string;
  customerName: string;
  location: string;
  celebration: string;
  dateLabel: string;
}

export interface CustomizerAddon {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  image: StaticImageData;
  imageAlt: string;
  inputType?: "digits" | "text";
  inputLabel?: string;
  inputPlaceholder?: string;
  defaultInputValue?: string;
}

export interface PackageFaq {
  id: string;
  question: string;
  answer: string;
}

export interface PackageDetail {
  id: string;
  title: string;
  breadcrumbCategory: string;
  occasion: DecorPackage["occasion"];
  rating: number;
  verifiedSetups: number;
  price: number;
  mrp: number;
  shortDescription: string;
  gallery: GalleryImage[];
  whatsIncluded: string[];
  setupInfo: {
    setupTime: string;
    spaceRequired: string;
    wallSafety: string;
    powerRequired: string;
    rentedItemsNote: string;
  };
  customerPhotos: CustomerPhoto[];
}

export const CUSTOMIZER_TIME_SLOTS = [
  "11 AM – 1 PM",
  "2 PM – 4 PM",
  "5 PM – 7 PM",
  "8 PM – 10 PM",
] as const;

export const CUSTOMIZER_ADDONS: CustomizerAddon[] = [
  {
    id: "foil-age-numbers",
    title: "Foil Age Number Balloons",
    subtitle: "32-inch metallic rose-gold & champagne foil digits",
    price: 399,
    image: pdpAddonFoilNumbers,
    imageAlt: "32-inch metallic rose-gold and champagne foil number balloons",
    inputType: "digits",
    inputLabel: "Age / Milestone Digits",
    inputPlaceholder: "e.g. 25",
    defaultInputValue: "25",
  },
  {
    id: "custom-name-neon",
    title: "Custom Name Neon / Acrylic Board",
    subtitle: "Personalized glowing script name or mirror acrylic cutout",
    price: 599,
    image: occasionCustomNeon,
    imageAlt: "Custom warm script neon name sign on a shimmer backdrop",
    inputType: "text",
    inputLabel: "Name to Display",
    inputPlaceholder: "e.g. Ananya",
    defaultInputValue: "",
  },
  {
    id: "rose-petals-tealights",
    title: "Rose Petals & 24 LED Tealight Candles",
    subtitle: "Fresh rose petal floor framing with warm flickering LED candles",
    price: 499,
    image: occasionRomanticAnniversary,
    imageAlt: "Fresh rose petals and warm flickering LED tealight candles",
  },
];

export const PACKAGE_FAQS: PackageFaq[] = [
  {
    id: "faq-wall-damage",
    question: "Will the balloons or backdrop damage my wall paint?",
    answer:
      "Never. The sequin shimmer wall mounts on a freestanding weighted metal frame—no nails or drilling required. Balloon clusters use removable 3M low-tack architectural adhesive designed specifically for matte, emulsion, and wallpapered home walls.",
  },
  {
    id: "faq-setup-timing",
    question: "How long does setup take and when will the decorator arrive?",
    answer:
      "Our trained 2-person styling crew arrives within your selected 2-hour arrival window and completes the full installation in 60–75 minutes. You receive live WhatsApp updates 45 minutes prior to arrival.",
  },
  {
    id: "faq-rented-items",
    question: "Which items are rented and how does pickup work?",
    answer:
      "All metallic and chrome balloons are yours to keep. The sequin shimmer wall frame, neon sign, and lighting accessories are rented for 24 hours—our team returns the next day at your preferred time for a complimentary, 15-minute dismantle.",
  },
  {
    id: "faq-cancellation",
    question: "What is your cancellation and rescheduling policy?",
    answer:
      "Enjoy 100% free date or time-slot rescheduling up to 6 hours before your scheduled window. Cancellations made 24+ hours prior receive an instant 100% refund to your original payment method.",
  },
];

const ROSE_GOLD_DETAIL: PackageDetail = {
  id: "rose-gold-sequin-arch",
  title: "Rose Gold Sequin Arch Setup",
  breadcrumbCategory: "Birthdays",
  occasion: "Birthday",
  rating: 4.9,
  verifiedSetups: 142,
  price: 2499,
  mrp: 3200,
  shortDescription:
    "Our signature milestone birthday backdrop combining a shimmering rose-gold sequin wall, an asymmetric 150-balloon chrome garland, and a glowing warm-white Happy Birthday neon sign.",
  gallery: [
    {
      id: "rg-main",
      src: occasionBirthdayLuxe,
      alt: "Rose Gold Sequin Arch Setup with blush and chrome gold balloon garland and Happy Birthday neon sign",
      caption: "Full 8ft x 8ft Front View · Living Room Edition",
    },
    {
      id: "rg-angle",
      src: pdpRoseGoldAngle,
      alt: "Three-quarter close-up view of the rose-gold sequin shimmer panels and metallic chrome balloon arch",
      caption: "Close-Up Detail · Chrome & Double-Stuffed Blush Balloons",
    },
    {
      id: "rg-evening",
      src: pdpRoseGoldEvening,
      alt: "Evening glow view of the rose-gold shimmer wall with warm fairy lights and glowing candles",
      caption: "Evening Mood Lighting · Shimmer & Warm LED Glow",
    },
    {
      id: "rg-foil",
      src: pdpAddonFoilNumbers,
      alt: "Rose-gold and champagne 32-inch foil age number balloons paired with chrome cluster",
      caption: "Optional Add-On Preview · 32-inch Foil Number Cluster",
    },
  ],
  whatsIncluded: [
    "150 Metallic & Chrome Balloons",
    "1 Happy Birthday Neon Sign (Rented)",
    "Sequin Shimmer Wall Backdrop (Rented)",
    "Professional Decorator Setup",
    "Warm-White Fairy Curtain Accent Lights",
    "Freestanding Weighted Backdrop Stand",
    "Wall-Safe 3M Adhesive & Zero-Residue Mounts",
    "Complimentary Next-Day Rented Prop Pickup",
  ],
  setupInfo: {
    setupTime: "60–75 mins",
    spaceRequired: "8ft x 8ft wall",
    wallSafety:
      "100% Wall-Safe Adhesive Guarantee — freestanding shimmer stand plus low-tack 3M removable mounts leave zero paint peeling or marks.",
    powerRequired:
      "1 standard household power socket within 8 feet for the warm-white neon sign and fairy lights (we bring a 10ft extension cord).",
    rentedItemsNote:
      "All 150 balloons stay with you. The shimmer wall stand, sequin panels, and neon sign are collected the next day at your convenience.",
  },
  customerPhotos: [
    {
      id: "cust-1",
      src: pdpCustomerPhoto1,
      alt: "Unedited customer photo of Rose Gold Sequin Arch Setup behind a living room sofa in Dwarka",
      customerName: "Ananya Verma",
      location: "Dwarka Sector 12",
      celebration: "28th Birthday",
      dateLabel: "Booked 4 days ago",
    },
    {
      id: "cust-2",
      src: pdpCustomerPhoto2,
      alt: "Unedited customer photo of Rose Gold Sequin Arch Setup in a Gurugram dining space with cake table",
      customerName: "Kritika Malhotra",
      location: "DLF Phase 4, Gurugram",
      celebration: "30th Milestone",
      dateLabel: "Booked last week",
    },
    {
      id: "cust-3",
      src: pdpCustomerPhoto3,
      alt: "Unedited customer photo of Rose Gold Sequin Arch Setup as a midnight bedroom surprise in South Delhi",
      customerName: "Siddharth Mehra",
      location: "Greater Kailash II",
      celebration: "Midnight Surprise",
      dateLabel: "Booked 2 weeks ago",
    },
  ],
};

const OCCASION_BREADCRUMB: Record<DecorPackage["occasion"], string> = {
  Birthday: "Birthdays",
  Anniversary: "Anniversaries",
  "Welcome Baby": "Baby Shower",
  Proposal: "Proposals",
  Festive: "Festive",
  Custom: "Custom Setups",
};

export function getPackageDetailById(id: string): PackageDetail {
  if (id === "rose-gold-sequin-arch" || id === "rose-gold-sequin-arch-setup") {
    return ROSE_GOLD_DETAIL;
  }

  const pkg = TRENDING_PACKAGES.find((item) => item.id === id);
  if (!pkg) {
    return ROSE_GOLD_DETAIL;
  }

  const extraGalleryImages: GalleryImage[] = [
    {
      id: `${pkg.id}-main`,
      src: pkg.image,
      alt: pkg.imageAlt,
      caption: `${pkg.title} · Signature Front View`,
    },
    {
      id: `${pkg.id}-angle`,
      src: pkg.occasion === "Birthday" ? pdpRoseGoldAngle : heroBalloonArch,
      alt: `${pkg.title} sculpted balloon garland close-up`,
      caption: "Sculpted Chrome & Pastel Balloon Detailing",
    },
    {
      id: `${pkg.id}-evening`,
      src:
        pkg.occasion === "Festive"
          ? occasionHaldiFestive
          : pkg.occasion === "Welcome Baby"
            ? occasionBabyShower
            : pdpRoseGoldEvening,
      alt: `${pkg.title} evening ambient lighting preview`,
      caption: "Warm Evening Ambient Glow",
    },
    {
      id: `${pkg.id}-neon`,
      src: occasionCustomNeon,
      alt: `${pkg.title} personalization preview`,
      caption: "Optional Custom Name & Neon Styling",
    },
  ];

  return {
    id: pkg.id,
    title: pkg.title,
    breadcrumbCategory: OCCASION_BREADCRUMB[pkg.occasion],
    occasion: pkg.occasion,
    rating: 4.9,
    verifiedSetups: 96 + (pkg.price % 55),
    price: pkg.price,
    mrp: pkg.mrp,
    shortDescription: `Curated ${pkg.occasion.toLowerCase()} home installation designed for apartment living rooms and bedrooms, styled cleanly by verified Himnts decorators in ${pkg.duration}.`,
    gallery: extraGalleryImages,
    whatsIncluded: [
      pkg.highlights[0],
      pkg.highlights[1],
      pkg.highlights[2],
      "Professional Decorator Setup",
      "Warm Ambient Accent Lighting",
      "Freestanding Backdrop Frame (Where Applicable)",
      "Wall-Safe 3M Low-Tack Mounting Tape",
      "Complimentary Next-Day Rented Prop Pickup",
    ],
    setupInfo: {
      setupTime: pkg.duration === "60 mins" ? "60–75 mins" : `${pkg.duration}`,
      spaceRequired: "8ft x 8ft wall",
      wallSafety:
        "100% Wall-Safe Adhesive Guarantee — zero nails, zero drilling, and residue-free 3M mounting tape safe for interior paint.",
      powerRequired:
        "1 standard power socket nearby for LED lighting or neon signage (extension cord included).",
      rentedItemsNote:
        "All balloons and fresh florals remain with you. Any structural stands, shimmer frames, or neon signs are picked up next day at no extra cost.",
    },
    customerPhotos: ROSE_GOLD_DETAIL.customerPhotos,
  };
}

export function getSimilarPackages(currentId: string): DecorPackage[] {
  return TRENDING_PACKAGES.filter((pkg) => pkg.id !== currentId).slice(0, 4);
}
