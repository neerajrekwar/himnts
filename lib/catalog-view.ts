import type { StaticImageData } from "next/image";

import heroBalloonArch from "@/src/assets/images/hero_balloon_arch_1795902314396.jpg";
import occasionBabyShower from "@/src/assets/images/occasion_baby_shower_1795902316823.jpg";
import occasionBirthdayLuxe from "@/src/assets/images/occasion_birthday_luxe_1795902315549.jpg";
import occasionCustomNeon from "@/src/assets/images/occasion_custom_neon_1795902320469.jpg";
import occasionHaldiFestive from "@/src/assets/images/occasion_haldi_festive_1795902319544.jpg";
import occasionRomanticAnniversary from "@/src/assets/images/occasion_romantic_anniversary_1795902316154.jpg";
import pdpRoseGoldAngle from "@/src/assets/images/pdp_rose_gold_angle_1795903529672.jpg";
import pdpRoseGoldEvening from "@/src/assets/images/pdp_rose_gold_evening_1795903531616.jpg";

import {
  SWISS_CATALOG,
  type DecorPackage,
  type SwissOccasionKey,
} from "@/data/himnts-catalog";
import {
  getPackageDetailById,
  type GalleryImage,
  type PackageDetail,
} from "@/data/himnts-package-details";
import type {
  AdminCategory,
  AdminPackage,
  CategoryGroup,
} from "@/lib/admin-types";

export interface CatalogCategoryItem {
  id: string;
  name: string;
  slug: string;
  group: CategoryGroup;
  description: string;
  startingPrice: number;
  displayOrder: number;
  isFeatured: boolean;
}

export interface CatalogPackageItem {
  id: string;
  slug: string;
  sku: string;
  title: string;
  categoryId: string;
  categoryName: string;
  group: CategoryGroup;
  occasion: SwissOccasionKey;
  price: number;
  mrp: number;
  duration: string;
  spaceRequired: string;
  highlights: string[];
  description: string;
  sameDayEligible: boolean;
  isFeatured: boolean;
  photoTag: string;
  image: StaticImageData | string;
  imageAlt: string;
}

const SLUG_IMAGE_MAP: Record<string, StaticImageData> = {
  "rose-gold-sequin-arch": occasionBirthdayLuxe,
  "midnight-champagne-express": heroBalloonArch,
  "candlelight-canopy-suite": occasionRomanticAnniversary,
  "pastel-cloud-welcome-baby": occasionBabyShower,
  "petite-blush-welcome-corner": occasionBabyShower,
  "marigold-brass-haldi-ring": occasionHaldiFestive,
  "mehendi-gota-canopy": occasionHaldiFestive,
  "grand-store-inauguration": pdpRoseGoldAngle,
  "office-achievement-wall": pdpRoseGoldEvening,
  "golden-hour-neon-studio": occasionCustomNeon,
  "starlight-proposal-suite": occasionRomanticAnniversary,
};

const CATEGORY_IMAGE_MAP: Record<string, StaticImageData> = {
  "cat-birthday": occasionBirthdayLuxe,
  "cat-wedding-haldi": occasionHaldiFestive,
  "cat-wedding-mehendi": occasionHaldiFestive,
  "cat-wedding-sangeet": occasionRomanticAnniversary,
  "cat-baby-shower": occasionBabyShower,
  "cat-inauguration": heroBalloonArch,
  "cat-office-achievement": pdpRoseGoldEvening,
  "cat-anniversary": occasionRomanticAnniversary,
  "cat-proposal": occasionRomanticAnniversary,
  "cat-custom-neon": occasionCustomNeon,
};

const GROUP_IMAGE_MAP: Record<CategoryGroup, StaticImageData> = {
  Personal: occasionBirthdayLuxe,
  Wedding: occasionHaldiFestive,
  Corporate: heroBalloonArch,
  Festive: occasionHaldiFestive,
  Custom: occasionCustomNeon,
};

const SWISS_OCCASION_TO_CATEGORY: Record<SwissOccasionKey, string> = {
  BIRTHDAY: "cat-birthday",
  ANNIVERSARY: "cat-anniversary",
  "WELCOME BABY": "cat-baby-shower",
  PROPOSAL: "cat-proposal",
  FESTIVE: "cat-wedding-haldi",
  CUSTOM: "cat-custom-neon",
};

const CATEGORY_TO_OCCASION: Record<string, SwissOccasionKey> = {
  "cat-birthday": "BIRTHDAY",
  "cat-anniversary": "ANNIVERSARY",
  "cat-baby-shower": "WELCOME BABY",
  "cat-proposal": "PROPOSAL",
  "cat-wedding-haldi": "FESTIVE",
  "cat-wedding-mehendi": "FESTIVE",
  "cat-wedding-sangeet": "FESTIVE",
  "cat-inauguration": "CUSTOM",
  "cat-office-achievement": "CUSTOM",
  "cat-custom-neon": "CUSTOM",
};

function resolvePackageImage(
  slug: string,
  categoryId: string,
  group: CategoryGroup
): StaticImageData {
  return (
    SLUG_IMAGE_MAP[slug] ||
    CATEGORY_IMAGE_MAP[categoryId] ||
    GROUP_IMAGE_MAP[group] ||
    heroBalloonArch
  );
}

function makeSku(id: string, index: number): string {
  const num = id.replace(/\D/g, "");
  if (num.length >= 3) return `HMT-${num.slice(0, 3)}`;
  return `HMT-${String(101 + index).padStart(3, "0")}`;
}

export function buildCatalogDirectoryData(
  rawCategories: AdminCategory[],
  rawPackages: AdminPackage[]
): {
  categories: CatalogCategoryItem[];
  packages: CatalogPackageItem[];
} {
  const activeCategories: CatalogCategoryItem[] = rawCategories
    .filter((cat) => cat.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((cat) => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      group: cat.group,
      description: cat.description,
      startingPrice: cat.startingPrice,
      displayOrder: cat.displayOrder,
      isFeatured: cat.isFeatured,
    }));

  const categoryMap = new Map(activeCategories.map((c) => [c.id, c]));
  const swissBySlug = new Map(SWISS_CATALOG.map((s) => [s.packageSlug, s]));

  const packages: CatalogPackageItem[] = [];
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();

  rawPackages
    .filter((pkg) => pkg.status === "Active")
    .forEach((pkg, idx) => {
      const cat = categoryMap.get(pkg.categoryId);
      const group: CategoryGroup = cat?.group ?? "Custom";
      const swissMatch = swissBySlug.get(pkg.slug);
      const occasion =
        swissMatch?.occasion ??
        CATEGORY_TO_OCCASION[pkg.categoryId] ??
        (group === "Festive" || group === "Wedding" ? "FESTIVE" : "CUSTOM");

      seenIds.add(pkg.id);
      seenIds.add(pkg.slug);
      seenTitles.add(pkg.title.toLowerCase());

      packages.push({
        id: pkg.id,
        slug: pkg.slug,
        sku: pkg.sku || swissMatch?.sku || makeSku(pkg.id, idx),
        title: pkg.title,
        categoryId: pkg.categoryId,
        categoryName: cat?.name || pkg.categoryName || "Signature Setups",
        group,
        occasion,
        price: pkg.price,
        mrp: pkg.mrp,
        duration: pkg.duration || "60–90 mins",
        spaceRequired: pkg.spaceRequired || "8ft x 8ft wall",
        highlights:
          pkg.highlights && pkg.highlights.length > 0
            ? pkg.highlights
            : ["Wall-Safe Installation", "Verified Himnts Stylists"],
        description: pkg.description,
        sameDayEligible: pkg.sameDayEligible,
        isFeatured: pkg.isFeatured,
        photoTag:
          pkg.photoTag ||
          swissMatch?.photoTag ||
          `${pkg.sameDayEligible ? "90-MIN EXPRESS" : "CURATED"} · ${group.toUpperCase()}`,
        image:
          pkg.coverImageUrl ||
          pkg.gallery?.[0]?.url ||
          swissMatch?.image ||
          resolvePackageImage(pkg.slug, pkg.categoryId, group),
        imageAlt:
          pkg.gallery?.[0]?.alt ||
          swissMatch?.imageAlt ||
          `${pkg.title} event decoration setup`,
      });
    });

  // Include additional curated express setups from SWISS_CATALOG not already in CMS packages
  SWISS_CATALOG.forEach((item) => {
    const mappedCategoryId =
      SWISS_OCCASION_TO_CATEGORY[item.occasion] || "cat-birthday";
    const cat = categoryMap.get(mappedCategoryId);

    const alreadyInCms =
      seenIds.has(item.packageSlug) &&
      packages.some(
        (existing) =>
          existing.slug === item.packageSlug &&
          Math.abs(existing.price - item.price) < 400
      );

    if (alreadyInCms || seenTitles.has(item.title.toLowerCase())) {
      return;
    }

    seenTitles.add(item.title.toLowerCase());
    packages.push({
      id: item.id,
      slug: item.packageSlug,
      sku: item.sku,
      title: item.title,
      categoryId: mappedCategoryId,
      categoryName: cat?.name || item.occasion,
      group: cat?.group ?? (item.occasion === "FESTIVE" ? "Wedding" : "Personal"),
      occasion: item.occasion,
      price: item.price,
      mrp: item.mrp,
      duration: item.setupTime,
      spaceRequired: "8ft x 8ft wall",
      highlights: item.specs,
      description: item.imageAlt,
      sameDayEligible: item.isExpress90,
      isFeatured: true,
      photoTag: item.photoTag,
      image: item.image,
      imageAlt: item.imageAlt,
    });
  });

  return {
    categories: activeCategories,
    packages,
  };
}

const SWISS_TO_DECOR_OCCASION: Record<
  SwissOccasionKey,
  DecorPackage["occasion"]
> = {
  BIRTHDAY: "Birthday",
  ANNIVERSARY: "Anniversary",
  "WELCOME BABY": "Welcome Baby",
  PROPOSAL: "Proposal",
  FESTIVE: "Festive",
  CUSTOM: "Custom",
};

export function resolvePackageDetailFromDb(
  rawCategories: AdminCategory[],
  rawPackages: AdminPackage[],
  idOrSlug: string
): PackageDetail {
  const pkg = rawPackages.find(
    (p) => p.slug === idOrSlug || p.id === idOrSlug
  );
  if (!pkg) {
    return getPackageDetailById(idOrSlug);
  }

  const fallbackDetail = getPackageDetailById(pkg.slug);
  const cat = rawCategories.find((c) => c.id === pkg.categoryId);
  const group: CategoryGroup = cat?.group ?? "Custom";
  const swissKey = CATEGORY_TO_OCCASION[pkg.categoryId] ?? "CUSTOM";
  const occasion = SWISS_TO_DECOR_OCCASION[swissKey] ?? "Custom";

  let gallery: GalleryImage[];
  if (pkg.gallery && pkg.gallery.length > 0) {
    gallery = pkg.gallery.map((g, i) => ({
      id: g.id || `${pkg.id}-g-${i}`,
      src: g.url,
      alt: g.alt || `${pkg.title} setup frame ${i + 1}`,
      caption: g.caption || `${pkg.title} · View ${i + 1}`,
    }));
  } else if (pkg.coverImageUrl) {
    gallery = [
      {
        id: `${pkg.id}-cover`,
        src: pkg.coverImageUrl,
        alt: `${pkg.title} main view`,
        caption: `${pkg.title} · Cover Setup View`,
      },
      ...fallbackDetail.gallery.slice(1),
    ];
  } else {
    const primaryFallback = resolvePackageImage(pkg.slug, pkg.categoryId, group);
    gallery = [
      {
        id: `${pkg.id}-main`,
        src: primaryFallback,
        alt: `${pkg.title} event setup`,
        caption: `${pkg.title} · Signature Front View`,
      },
      ...fallbackDetail.gallery.slice(1),
    ];
  }

  return {
    id: pkg.id,
    title: pkg.title,
    breadcrumbCategory: cat?.name || pkg.categoryName || fallbackDetail.breadcrumbCategory,
    occasion,
    rating: fallbackDetail.rating,
    verifiedSetups: fallbackDetail.verifiedSetups,
    price: pkg.price,
    mrp: pkg.mrp,
    shortDescription:
      pkg.description || fallbackDetail.shortDescription,
    gallery,
    whatsIncluded:
      pkg.highlights && pkg.highlights.length > 0
        ? pkg.highlights
        : fallbackDetail.whatsIncluded,
    setupInfo: {
      setupTime: pkg.duration || fallbackDetail.setupInfo.setupTime,
      spaceRequired:
        pkg.spaceRequired || fallbackDetail.setupInfo.spaceRequired,
      wallSafety: pkg.wallSafety || fallbackDetail.setupInfo.wallSafety,
      powerRequired:
        pkg.powerRequired || fallbackDetail.setupInfo.powerRequired,
      rentedItemsNote:
        pkg.rentedItemsNote || fallbackDetail.setupInfo.rentedItemsNote,
    },
    customerPhotos: fallbackDetail.customerPhotos,
  };
}

export function getSimilarPackagesFromDb(
  rawCategories: AdminCategory[],
  rawPackages: AdminPackage[],
  currentId: string
): DecorPackage[] {
  const { packages } = buildCatalogDirectoryData(rawCategories, rawPackages);
  return packages
    .filter((p) => p.id !== currentId && p.slug !== currentId)
    .slice(0, 4)
    .map((p) => ({
      id: p.slug,
      title: p.title,
      occasion: SWISS_TO_DECOR_OCCASION[p.occasion] ?? "Custom",
      duration: p.duration,
      price: p.price,
      mrp: p.mrp,
      highlights: [
        p.highlights[0] || "Curated Backdrop Setup",
        p.highlights[1] || "Warm Accent Lighting",
        p.highlights[2] || "Wall-Safe 3M Adhesive",
      ],
      image: p.image,
      imageAlt: p.imageAlt,
    }));
}
