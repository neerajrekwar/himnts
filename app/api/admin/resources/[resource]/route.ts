import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import {
  requireAdminAuth,
  sanitizeSafeUrl,
  slugifyText,
} from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type {
  AddonInputMode,
  AdminAddon,
  AdminBlogPost,
  AdminBooking,
  AdminCategory,
  AdminCoupon,
  AdminPackage,
  AdminPackageGalleryImage,
  AdminResourceKey,
  AdminServiceArea,
  BlogStatus,
  BookingWorkflowStatus,
  CategoryGroup,
  CouponDiscountType,
  CustomerReview,
  PackageStatus,
  PaymentStatus,
} from "@/lib/admin-types";

const VALID_RESOURCES = new Set<AdminResourceKey>([
  "categories",
  "packages",
  "blogs",
  "coupons",
  "bookings",
  "service-areas",
  "addons",
  "reviews",
]);

const VALID_CATEGORY_GROUPS: CategoryGroup[] = [
  "Wedding",
  "Personal",
  "Corporate",
  "Festive",
  "Custom",
];

const VALID_PACKAGE_STATUSES: PackageStatus[] = ["Active", "Draft", "Archived"];
const VALID_BLOG_STATUSES: BlogStatus[] = ["Published", "Draft", "Scheduled"];
const VALID_DISCOUNT_TYPES: CouponDiscountType[] = ["percentage", "flat"];
const VALID_BOOKING_STATUSES: BookingWorkflowStatus[] = [
  "Confirmed",
  "Stylist Assigned",
  "In Progress",
  "Completed",
  "Pickup Pending",
  "Cancelled",
];
const VALID_PAYMENT_STATUSES: PaymentStatus[] = [
  "Paid",
  "Pay After Setup",
  "Refunded",
];
const VALID_ADDON_INPUTS: AddonInputMode[] = ["none", "digits", "text"];

function str(val: unknown, maxLen = 200): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

function num(val: unknown, fallback = 0, min = 0, max = 1000000): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function bool(val: unknown, fallback = false): boolean {
  return typeof val === "boolean" ? val : fallback;
}

function oneOf<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val)
    ? (val as T)
    : fallback;
}

function parseResource(raw: string): AdminResourceKey | null {
  return VALID_RESOURCES.has(raw as AdminResourceKey)
    ? (raw as AdminResourceKey)
    : null;
}

function sanitizePackageGallery(raw: unknown): AdminPackageGalleryImage[] {
  if (!Array.isArray(raw)) return [];
  const items: AdminPackageGalleryImage[] = [];
  for (let i = 0; i < raw.length && items.length < 16; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const url = sanitizeSafeUrl(str(obj.url, 500));
    if (!url) continue;
    items.push({
      id: str(obj.id, 60) || `img-${crypto.randomUUID().slice(0, 6)}`,
      url,
      alt: str(obj.alt, 180) || "Himnts decoration package photo",
      caption: str(obj.caption, 140) || `Frame ${items.length + 1}`,
    });
  }
  return items;
}

interface RouteContext {
  params: Promise<{ resource: string }>;
}

export async function GET(req: NextRequest, context: RouteContext) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const { resource: rawResource } = await context.params;
  const resource = parseResource(rawResource);
  if (!resource) {
    return NextResponse.json({ error: "Unknown admin resource." }, { status: 404 });
  }

  const db = await readAdminDb();
  switch (resource) {
    case "categories":
      return NextResponse.json({ items: db.categories });
    case "packages": {
      const targetId = req.nextUrl.searchParams.get("id")?.trim();
      if (targetId) {
        const item = db.packages.find(
          (p) => p.id === targetId || p.slug === targetId
        );
        if (!item) {
          return NextResponse.json(
            { error: "Package not found." },
            { status: 404 }
          );
        }
        return NextResponse.json({ item, categories: db.categories });
      }
      return NextResponse.json({ items: db.packages, categories: db.categories });
    }
    case "blogs":
      return NextResponse.json({ items: db.blogs });
    case "coupons":
      return NextResponse.json({ items: db.coupons, categories: db.categories });
    case "bookings":
      return NextResponse.json({ items: db.bookings, packages: db.packages });
    case "service-areas":
      return NextResponse.json({ items: db.serviceAreas });
    case "addons":
      return NextResponse.json({ items: db.addons });
    case "reviews":
      return NextResponse.json({ items: db.reviews ?? [] });
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const { resource: rawResource } = await context.params;
  const resource = parseResource(rawResource);
  if (!resource) {
    return NextResponse.json({ error: "Unknown admin resource." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const db = await readAdminDb();
  const now = new Date().toISOString();

  switch (resource) {
    case "categories": {
      const name = str(body.name, 90);
      if (!name) {
        return NextResponse.json(
          { error: "Category name is required." },
          { status: 400 }
        );
      }
      const slug = slugifyText(str(body.slug, 90) || name);
      const item: AdminCategory = {
        id: `cat-${crypto.randomUUID().slice(0, 8)}`,
        name,
        slug: slug || `category-${Date.now()}`,
        group: oneOf(body.group, VALID_CATEGORY_GROUPS, "Personal"),
        description: str(body.description, 320),
        startingPrice: num(body.startingPrice, 1999, 0, 500000),
        displayOrder: num(body.displayOrder, db.categories.length + 1, 1, 999),
        isActive: bool(body.isActive, true),
        isFeatured: bool(body.isFeatured, false),
        updatedAt: now,
      };
      db.categories.push(item);
      db.categories.sort((a, b) => a.displayOrder - b.displayOrder);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "packages": {
      const title = str(body.title, 120);
      if (!title) {
        return NextResponse.json(
          { error: "Package title is required." },
          { status: 400 }
        );
      }
      const categoryId = str(body.categoryId, 80);
      const matchedCategory =
        db.categories.find((c) => c.id === categoryId) ?? db.categories[0];
      const price = num(body.price, 2499, 99, 500000);
      const mrp = Math.max(price, num(body.mrp, Math.round(price * 1.25), price, 1000000));
      const rawHighlights = Array.isArray(body.highlights)
        ? body.highlights
            .map((h) => str(h, 140))
            .filter(Boolean)
            .slice(0, 8)
        : [];

      const gallery = sanitizePackageGallery(body.gallery);
      const rawCover = sanitizeSafeUrl(str(body.coverImageUrl, 500));
      const coverImageUrl = rawCover || gallery[0]?.url || "";

      const item: AdminPackage = {
        id: slugifyText(str(body.slug, 80) || title) || `pkg-${crypto.randomUUID().slice(0, 6)}`,
        title,
        slug: slugifyText(str(body.slug, 80) || title) || `pkg-${Date.now()}`,
        sku: str(body.sku, 32) || undefined,
        categoryId: matchedCategory?.id ?? "cat-birthday",
        categoryName: matchedCategory?.name ?? str(body.categoryName, 90) ?? "Birthdays",
        price,
        mrp,
        duration: str(body.duration, 40) || "60–75 mins",
        spaceRequired: str(body.spaceRequired, 60) || "8ft x 8ft wall",
        highlights:
          rawHighlights.length > 0
            ? rawHighlights
            : ["Professional Decorator Setup", "Wall-Safe 3M Adhesive"],
        description: str(body.description, 1000),
        coverImageUrl: coverImageUrl || undefined,
        gallery: gallery.length > 0 ? gallery : undefined,
        photoTag: str(body.photoTag, 60) || undefined,
        wallSafety: str(body.wallSafety, 320) || undefined,
        powerRequired: str(body.powerRequired, 240) || undefined,
        rentedItemsNote: str(body.rentedItemsNote, 360) || undefined,
        status: oneOf(body.status, VALID_PACKAGE_STATUSES, "Active"),
        isFeatured: bool(body.isFeatured, false),
        sameDayEligible: bool(body.sameDayEligible, true),
        updatedAt: now,
      };
      // Ensure unique id
      if (db.packages.some((p) => p.id === item.id)) {
        item.id = `${item.id}-${crypto.randomUUID().slice(0, 4)}`;
      }
      db.packages.unshift(item);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "blogs": {
      const title = str(body.title, 150);
      if (!title) {
        return NextResponse.json(
          { error: "Blog post title is required." },
          { status: 400 }
        );
      }
      const slug = slugifyText(str(body.slug, 120) || title);
      const content = str(body.content, 12000);
      const wordCount = content ? content.split(/\s+/).filter(Boolean).length : 200;
      const estimatedRead = `${Math.max(1, Math.ceil(wordCount / 180))} min read`;

      const item: AdminBlogPost = {
        id: `blog-${crypto.randomUUID().slice(0, 8)}`,
        title,
        slug: slug || `post-${Date.now()}`,
        category: str(body.category, 60) || "Celebrations",
        author: str(body.author, 80) || auth.session.sub,
        excerpt: str(body.excerpt, 360),
        content,
        coverImageUrl: sanitizeSafeUrl(str(body.coverImageUrl, 300)),
        seoTitle: str(body.seoTitle, 140) || `${title} | Himnts`,
        seoDescription: str(body.seoDescription, 220) || str(body.excerpt, 200),
        readTime: str(body.readTime, 30) || estimatedRead,
        status: oneOf(body.status, VALID_BLOG_STATUSES, "Draft"),
        publishedAt: str(body.publishedAt, 20) || now.slice(0, 10),
        updatedAt: now,
      };
      db.blogs.unshift(item);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "coupons": {
      const code = str(body.code, 30)
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "");
      if (!code || code.length < 3) {
        return NextResponse.json(
          { error: "Coupon code must be at least 3 alphanumeric characters." },
          { status: 400 }
        );
      }
      if (db.coupons.some((c) => c.code === code)) {
        return NextResponse.json(
          { error: `Coupon code "${code}" already exists.` },
          { status: 409 }
        );
      }
      const discountType = oneOf(body.discountType, VALID_DISCOUNT_TYPES, "percentage");
      const discountValue = num(
        body.discountValue,
        10,
        1,
        discountType === "percentage" ? 90 : 50000
      );
      const item: AdminCoupon = {
        id: `cpn-${crypto.randomUUID().slice(0, 8)}`,
        code,
        description: str(body.description, 220),
        discountType,
        discountValue,
        minOrderValue: num(body.minOrderValue, 1500, 0, 500000),
        maxDiscount:
          discountType === "flat"
            ? discountValue
            : num(body.maxDiscount, 1000, 1, 100000),
        usageLimit: num(body.usageLimit, 200, 1, 100000),
        usedCount: 0,
        applicableCategory: str(body.applicableCategory, 90) || "All Categories",
        expiresAt: str(body.expiresAt, 20) || "2026-12-31",
        isActive: bool(body.isActive, true),
        updatedAt: now,
      };
      db.coupons.unshift(item);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "bookings": {
      const customerName = str(body.customerName, 100);
      const customerPhone = str(body.customerPhone, 25);
      const packageTitle = str(body.packageTitle, 120);
      if (!customerName || !customerPhone || !packageTitle) {
        return NextResponse.json(
          { error: "Customer name, phone, and package are required." },
          { status: 400 }
        );
      }
      const matchedPkg = db.packages.find((p) => p.title === packageTitle);
      const item: AdminBooking = {
        id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
        orderId: `HMT-${String(Date.now()).slice(-4)}`,
        customerName,
        customerPhone,
        packageTitle,
        categoryName: matchedPkg?.categoryName || str(body.categoryName, 90) || "Custom",
        eventDate: str(body.eventDate, 20) || now.slice(0, 10),
        timeSlot: str(body.timeSlot, 40) || "5 PM – 7 PM",
        pincode: str(body.pincode, 10).replace(/\D/g, "").slice(0, 6) || "110075",
        area: str(body.area, 120) || "Delhi NCR",
        totalAmount: num(body.totalAmount, matchedPkg?.price ?? 2499, 0, 1000000),
        couponCode: str(body.couponCode, 30).toUpperCase(),
        paymentStatus: oneOf(body.paymentStatus, VALID_PAYMENT_STATUSES, "Pay After Setup"),
        status: oneOf(body.status, VALID_BOOKING_STATUSES, "Confirmed"),
        assignedStylist: str(body.assignedStylist, 80) || "Pending Dispatch",
        notes: str(body.notes, 300),
        createdAt: now,
      };
      db.bookings.unshift(item);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "service-areas": {
      const zoneName = str(body.zoneName, 100);
      if (!zoneName) {
        return NextResponse.json(
          { error: "Zone name is required." },
          { status: 400 }
        );
      }
      const pincodes = Array.isArray(body.pincodes)
        ? body.pincodes
            .map((p) => str(p, 10).replace(/\D/g, "").slice(0, 6))
            .filter((p) => p.length === 6)
        : [];
      const item: AdminServiceArea = {
        id: `area-${crypto.randomUUID().slice(0, 8)}`,
        zoneName,
        city: str(body.city, 60) || "Delhi NCR",
        pincodes,
        expressSla: str(body.expressSla, 50) || "90 Min Express",
        deliveryFee: num(body.deliveryFee, 0, 0, 10000),
        isSameDayAvailable: bool(body.isSameDayAvailable, true),
        isActive: bool(body.isActive, true),
        updatedAt: now,
      };
      db.serviceAreas.push(item);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "addons": {
      const title = str(body.title, 100);
      if (!title) {
        return NextResponse.json(
          { error: "Add-on title is required." },
          { status: 400 }
        );
      }
      const item: AdminAddon = {
        id: `addon-${crypto.randomUUID().slice(0, 8)}`,
        title,
        subtitle: str(body.subtitle, 180),
        price: num(body.price, 399, 1, 100000),
        isRented: bool(body.isRented, false),
        requiresCustomInput: oneOf(body.requiresCustomInput, VALID_ADDON_INPUTS, "none"),
        stockCount: num(body.stockCount, 25, 0, 10000),
        isActive: bool(body.isActive, true),
        updatedAt: now,
      };
      db.addons.unshift(item);
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }

    case "reviews": {
      const packageTitle = str(body.packageTitle, 120);
      const title = str(body.title, 100);
      const comment = str(body.comment, 600);
      if (!packageTitle || title.length < 3 || comment.length < 10) {
        return NextResponse.json(
          { error: "Package title, headline (3+ chars), and comment (10+ chars) are required." },
          { status: 400 }
        );
      }
      const item: CustomerReview = {
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        userId: auth.session.accountId,
        userEmail: str(body.userEmail, 120) || auth.session.sub,
        username: str(body.username, 40) || "admin",
        customerName: str(body.customerName, 80) || auth.session.name,
        neighborhood: str(body.neighborhood, 80) || "Delhi NCR",
        packageTitle,
        ...(str(body.orderId, 32) ? { orderId: str(body.orderId, 32) } : {}),
        rating: num(body.rating, 5, 1, 5),
        title,
        comment,
        createdAt: now,
        updatedAt: now,
      };
      db.reviews = [item, ...(db.reviews ?? [])];
      await writeAdminDb(db);
      return NextResponse.json({ item }, { status: 201 });
    }
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const { resource: rawResource } = await context.params;
  const resource = parseResource(rawResource);
  if (!resource) {
    return NextResponse.json({ error: "Unknown admin resource." }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const id = str(body.id, 100);
  if (!id) {
    return NextResponse.json({ error: "Record id is required." }, { status: 400 });
  }

  const db = await readAdminDb();
  const now = new Date().toISOString();

  switch (resource) {
    case "categories": {
      const idx = db.categories.findIndex((c) => c.id === id);
      if (idx === -1) return NextResponse.json({ error: "Category not found." }, { status: 404 });
      const prev = db.categories[idx];
      const name = str(body.name, 90) || prev.name;
      const updated: AdminCategory = {
        ...prev,
        name,
        slug: slugifyText(str(body.slug, 90) || prev.slug || name) || prev.slug,
        group: oneOf(body.group, VALID_CATEGORY_GROUPS, prev.group),
        description:
          typeof body.description === "string"
            ? str(body.description, 320)
            : prev.description,
        startingPrice:
          body.startingPrice !== undefined
            ? num(body.startingPrice, prev.startingPrice, 0, 500000)
            : prev.startingPrice,
        displayOrder:
          body.displayOrder !== undefined
            ? num(body.displayOrder, prev.displayOrder, 1, 999)
            : prev.displayOrder,
        isActive: bool(body.isActive, prev.isActive),
        isFeatured: bool(body.isFeatured, prev.isFeatured),
        updatedAt: now,
      };
      db.categories[idx] = updated;
      db.categories.sort((a, b) => a.displayOrder - b.displayOrder);
      // Propagate category rename to packages
      db.packages = db.packages.map((p) =>
        p.categoryId === id ? { ...p, categoryName: updated.name } : p
      );
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "packages": {
      const idx = db.packages.findIndex((p) => p.id === id);
      if (idx === -1) return NextResponse.json({ error: "Package not found." }, { status: 404 });
      const prev = db.packages[idx];
      const categoryId = str(body.categoryId, 80) || prev.categoryId;
      const matchedCat = db.categories.find((c) => c.id === categoryId);
      const price =
        body.price !== undefined
          ? num(body.price, prev.price, 99, 500000)
          : prev.price;
      const mrp =
        body.mrp !== undefined
          ? Math.max(price, num(body.mrp, prev.mrp, price, 1000000))
          : Math.max(price, prev.mrp);
      const hasGalleryField = Array.isArray(body.gallery);
      const nextGallery = hasGalleryField
        ? sanitizePackageGallery(body.gallery)
        : prev.gallery;
      const hasCoverField = typeof body.coverImageUrl === "string";
      const nextCoverRaw = hasCoverField
        ? sanitizeSafeUrl(str(body.coverImageUrl, 500))
        : prev.coverImageUrl;
      const resolvedCover =
        nextCoverRaw || (nextGallery && nextGallery[0]?.url) || "";

      const updated: AdminPackage = {
        ...prev,
        title: str(body.title, 120) || prev.title,
        slug: slugifyText(str(body.slug, 80) || prev.slug) || prev.slug,
        sku:
          typeof body.sku === "string"
            ? str(body.sku, 32) || undefined
            : prev.sku,
        categoryId,
        categoryName: matchedCat?.name ?? prev.categoryName,
        price,
        mrp,
        duration: str(body.duration, 40) || prev.duration,
        spaceRequired: str(body.spaceRequired, 60) || prev.spaceRequired,
        highlights: Array.isArray(body.highlights)
          ? body.highlights.map((h) => str(h, 140)).filter(Boolean).slice(0, 8)
          : prev.highlights,
        description:
          typeof body.description === "string"
            ? str(body.description, 1000)
            : prev.description,
        coverImageUrl: resolvedCover || undefined,
        gallery:
          nextGallery && nextGallery.length > 0 ? nextGallery : undefined,
        photoTag:
          typeof body.photoTag === "string"
            ? str(body.photoTag, 60) || undefined
            : prev.photoTag,
        wallSafety:
          typeof body.wallSafety === "string"
            ? str(body.wallSafety, 320) || undefined
            : prev.wallSafety,
        powerRequired:
          typeof body.powerRequired === "string"
            ? str(body.powerRequired, 240) || undefined
            : prev.powerRequired,
        rentedItemsNote:
          typeof body.rentedItemsNote === "string"
            ? str(body.rentedItemsNote, 360) || undefined
            : prev.rentedItemsNote,
        status: oneOf(body.status, VALID_PACKAGE_STATUSES, prev.status),
        isFeatured: bool(body.isFeatured, prev.isFeatured),
        sameDayEligible: bool(body.sameDayEligible, prev.sameDayEligible),
        updatedAt: now,
      };
      db.packages[idx] = updated;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "blogs": {
      const idx = db.blogs.findIndex((b) => b.id === id);
      if (idx === -1) return NextResponse.json({ error: "Blog post not found." }, { status: 404 });
      const prev = db.blogs[idx];
      const title = str(body.title, 150) || prev.title;
      const content =
        typeof body.content === "string" ? str(body.content, 12000) : prev.content;
      const updated: AdminBlogPost = {
        ...prev,
        title,
        slug: slugifyText(str(body.slug, 120) || prev.slug || title) || prev.slug,
        category: str(body.category, 60) || prev.category,
        author: str(body.author, 80) || prev.author,
        excerpt:
          typeof body.excerpt === "string" ? str(body.excerpt, 360) : prev.excerpt,
        content,
        coverImageUrl:
          typeof body.coverImageUrl === "string"
            ? sanitizeSafeUrl(str(body.coverImageUrl, 300))
            : prev.coverImageUrl,
        seoTitle: str(body.seoTitle, 140) || prev.seoTitle,
        seoDescription:
          typeof body.seoDescription === "string"
            ? str(body.seoDescription, 220)
            : prev.seoDescription,
        readTime: str(body.readTime, 30) || prev.readTime,
        status: oneOf(body.status, VALID_BLOG_STATUSES, prev.status),
        publishedAt: str(body.publishedAt, 20) || prev.publishedAt,
        updatedAt: now,
      };
      db.blogs[idx] = updated;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "coupons": {
      const idx = db.coupons.findIndex((c) => c.id === id);
      if (idx === -1) return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
      const prev = db.coupons[idx];
      const code =
        str(body.code, 30)
          .toUpperCase()
          .replace(/[^A-Z0-9_-]/g, "") || prev.code;
      if (
        code !== prev.code &&
        db.coupons.some((c) => c.code === code && c.id !== id)
      ) {
        return NextResponse.json(
          { error: `Coupon code "${code}" already exists.` },
          { status: 409 }
        );
      }
      const discountType = oneOf(
        body.discountType,
        VALID_DISCOUNT_TYPES,
        prev.discountType
      );
      const discountValue =
        body.discountValue !== undefined
          ? num(
              body.discountValue,
              prev.discountValue,
              1,
              discountType === "percentage" ? 90 : 50000
            )
          : prev.discountValue;
      const updated: AdminCoupon = {
        ...prev,
        code,
        description:
          typeof body.description === "string"
            ? str(body.description, 220)
            : prev.description,
        discountType,
        discountValue,
        minOrderValue:
          body.minOrderValue !== undefined
            ? num(body.minOrderValue, prev.minOrderValue, 0, 500000)
            : prev.minOrderValue,
        maxDiscount:
          discountType === "flat"
            ? discountValue
            : body.maxDiscount !== undefined
              ? num(body.maxDiscount, prev.maxDiscount, 1, 100000)
              : prev.maxDiscount,
        usageLimit:
          body.usageLimit !== undefined
            ? num(body.usageLimit, prev.usageLimit, 1, 100000)
            : prev.usageLimit,
        applicableCategory:
          str(body.applicableCategory, 90) || prev.applicableCategory,
        expiresAt: str(body.expiresAt, 20) || prev.expiresAt,
        isActive: bool(body.isActive, prev.isActive),
        updatedAt: now,
      };
      db.coupons[idx] = updated;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "bookings": {
      const idx = db.bookings.findIndex((b) => b.id === id);
      if (idx === -1) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
      const prev = db.bookings[idx];
      const updated: AdminBooking = {
        ...prev,
        customerName: str(body.customerName, 100) || prev.customerName,
        customerPhone: str(body.customerPhone, 25) || prev.customerPhone,
        packageTitle: str(body.packageTitle, 120) || prev.packageTitle,
        eventDate: str(body.eventDate, 20) || prev.eventDate,
        timeSlot: str(body.timeSlot, 40) || prev.timeSlot,
        pincode:
          typeof body.pincode === "string"
            ? body.pincode.replace(/\D/g, "").slice(0, 6) || prev.pincode
            : prev.pincode,
        area: str(body.area, 120) || prev.area,
        totalAmount:
          body.totalAmount !== undefined
            ? num(body.totalAmount, prev.totalAmount, 0, 1000000)
            : prev.totalAmount,
        paymentStatus: oneOf(
          body.paymentStatus,
          VALID_PAYMENT_STATUSES,
          prev.paymentStatus
        ),
        status: oneOf(body.status, VALID_BOOKING_STATUSES, prev.status),
        assignedStylist:
          typeof body.assignedStylist === "string"
            ? str(body.assignedStylist, 80)
            : prev.assignedStylist,
        notes: typeof body.notes === "string" ? str(body.notes, 300) : prev.notes,
      };
      db.bookings[idx] = updated;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "service-areas": {
      const idx = db.serviceAreas.findIndex((s) => s.id === id);
      if (idx === -1) return NextResponse.json({ error: "Service area not found." }, { status: 404 });
      const prev = db.serviceAreas[idx];
      const updated: AdminServiceArea = {
        ...prev,
        zoneName: str(body.zoneName, 100) || prev.zoneName,
        city: str(body.city, 60) || prev.city,
        pincodes: Array.isArray(body.pincodes)
          ? body.pincodes
              .map((p) => str(p, 10).replace(/\D/g, "").slice(0, 6))
              .filter((p) => p.length === 6)
          : prev.pincodes,
        expressSla: str(body.expressSla, 50) || prev.expressSla,
        deliveryFee:
          body.deliveryFee !== undefined
            ? num(body.deliveryFee, prev.deliveryFee, 0, 10000)
            : prev.deliveryFee,
        isSameDayAvailable: bool(body.isSameDayAvailable, prev.isSameDayAvailable),
        isActive: bool(body.isActive, prev.isActive),
        updatedAt: now,
      };
      db.serviceAreas[idx] = updated;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "addons": {
      const idx = db.addons.findIndex((a) => a.id === id);
      if (idx === -1) return NextResponse.json({ error: "Add-on not found." }, { status: 404 });
      const prev = db.addons[idx];
      const updated: AdminAddon = {
        ...prev,
        title: str(body.title, 100) || prev.title,
        subtitle:
          typeof body.subtitle === "string"
            ? str(body.subtitle, 180)
            : prev.subtitle,
        price:
          body.price !== undefined
            ? num(body.price, prev.price, 1, 100000)
            : prev.price,
        isRented: bool(body.isRented, prev.isRented),
        requiresCustomInput: oneOf(
          body.requiresCustomInput,
          VALID_ADDON_INPUTS,
          prev.requiresCustomInput
        ),
        stockCount:
          body.stockCount !== undefined
            ? num(body.stockCount, prev.stockCount, 0, 10000)
            : prev.stockCount,
        isActive: bool(body.isActive, prev.isActive),
        updatedAt: now,
      };
      db.addons[idx] = updated;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }

    case "reviews": {
      const reviews = db.reviews ?? [];
      const idx = reviews.findIndex((r) => r.id === id);
      if (idx === -1) return NextResponse.json({ error: "Review not found." }, { status: 404 });
      const prev = reviews[idx];
      const updated: CustomerReview = {
        ...prev,
        packageTitle: str(body.packageTitle, 120) || prev.packageTitle,
        customerName: str(body.customerName, 80) || prev.customerName,
        neighborhood: str(body.neighborhood, 80) || prev.neighborhood,
        rating: body.rating !== undefined ? num(body.rating, prev.rating, 1, 5) : prev.rating,
        title: str(body.title, 100) || prev.title,
        comment: str(body.comment, 600) || prev.comment,
        updatedAt: now,
      };
      reviews[idx] = updated;
      db.reviews = reviews;
      await writeAdminDb(db);
      return NextResponse.json({ item: updated });
    }
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const { resource: rawResource } = await context.params;
  const resource = parseResource(rawResource);
  if (!resource) {
    return NextResponse.json({ error: "Unknown admin resource." }, { status: 404 });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing ?id= parameter." }, { status: 400 });
  }

  const db = await readAdminDb();
  let removed = false;

  switch (resource) {
    case "categories": {
      const before = db.categories.length;
      db.categories = db.categories.filter((c) => c.id !== id);
      removed = db.categories.length < before;
      break;
    }
    case "packages": {
      const before = db.packages.length;
      db.packages = db.packages.filter((p) => p.id !== id);
      removed = db.packages.length < before;
      break;
    }
    case "blogs": {
      const before = db.blogs.length;
      db.blogs = db.blogs.filter((b) => b.id !== id);
      removed = db.blogs.length < before;
      break;
    }
    case "coupons": {
      const before = db.coupons.length;
      db.coupons = db.coupons.filter((c) => c.id !== id);
      removed = db.coupons.length < before;
      break;
    }
    case "bookings": {
      const before = db.bookings.length;
      db.bookings = db.bookings.filter((b) => b.id !== id);
      removed = db.bookings.length < before;
      break;
    }
    case "service-areas": {
      const before = db.serviceAreas.length;
      db.serviceAreas = db.serviceAreas.filter((s) => s.id !== id);
      removed = db.serviceAreas.length < before;
      break;
    }
    case "addons": {
      const before = db.addons.length;
      db.addons = db.addons.filter((a) => a.id !== id);
      removed = db.addons.length < before;
      break;
    }
    case "reviews": {
      const reviews = db.reviews ?? [];
      const before = reviews.length;
      db.reviews = reviews.filter((r) => r.id !== id);
      removed = db.reviews.length < before;
      break;
    }
  }

  if (!removed) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  await writeAdminDb(db);
  return NextResponse.json({ deletedId: id });
}
