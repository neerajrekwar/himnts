"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  ImagePlus,
  Link2,
  Star,
  Trash2,
  Upload,
} from "lucide-react";

import { formatINR } from "@/data/himnts-catalog";
import type {
  AdminCategory,
  AdminPackage,
  AdminPackageGalleryImage,
  PackageStatus,
} from "@/lib/admin-types";
import { slugifyText } from "@/lib/slugify";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface PackageEditorFormProps {
  mode: "create" | "edit";
  packageId?: string;
}

const DEFAULT_WALL_SAFETY =
  "100% Wall-Safe Adhesive Guarantee — zero nails, zero drilling, and residue-free 3M mounting tape safe for interior paint.";
const DEFAULT_POWER_REQ =
  "1 standard power socket nearby for LED lighting or neon signage (extension cord included).";
const DEFAULT_RENTED_NOTE =
  "All balloons and fresh florals remain with you. Any structural stands, shimmer frames, or neon signs are collected the next day at your convenience.";

export function PackageEditorForm({ mode, packageId }: PackageEditorFormProps) {
  const router = useRouter();
  const { adminFetch } = useAdminAuth();

  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState("");
  const [categories, setCategories] = useState<AdminCategory[]>([]);

  // Identity & Category
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("cat-birthday");
  const [status, setStatus] = useState<PackageStatus>("Active");
  const [photoTag, setPhotoTag] = useState("");

  // Pricing & Specs
  const [price, setPrice] = useState("2499");
  const [mrp, setMrp] = useState("3200");
  const [duration, setDuration] = useState("60–75 mins");
  const [spaceRequired, setSpaceRequired] = useState("8ft x 8ft wall");
  const [isFeatured, setIsFeatured] = useState(false);
  const [sameDayEligible, setSameDayEligible] = useState(true);

  // Copy, Highlights & Spec Sheet
  const [description, setDescription] = useState("");
  const [highlightsText, setHighlightsText] = useState(
    "150 Metallic & Chrome Balloons\nWarm LED Backdrop Lighting\nWall-Safe 3M Adhesive Guarantee"
  );
  const [wallSafety, setWallSafety] = useState(DEFAULT_WALL_SAFETY);
  const [powerRequired, setPowerRequired] = useState(DEFAULT_POWER_REQ);
  const [rentedItemsNote, setRentedItemsNote] = useState(DEFAULT_RENTED_NOTE);

  // Photo Gallery & Cover
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [gallery, setGallery] = useState<AdminPackageGalleryImage[]>([]);
  const [externalImageUrl, setExternalImageUrl] = useState("");
  const [externalCaption, setExternalCaption] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const endpoint =
      mode === "edit" && packageId
        ? `/api/admin/resources/packages?id=${encodeURIComponent(packageId)}`
        : "/api/admin/resources/packages";

    adminFetch(endpoint)
      .then(async (res) => ({
        ok: res.ok,
        status: res.status,
        data: await res.json().catch(() => ({})),
      }))
      .then(({ ok, status: resStatus, data }) => {
        if (!active) return;
        const cats = Array.isArray(data.categories)
          ? (data.categories as AdminCategory[])
          : [];
        setCategories(cats);

        if (mode === "create") {
          if (cats.length > 0) {
            setCategoryId(cats[0].id);
          }
          return;
        }

        if (!ok || !data.item) {
          setNotFoundError(
            resStatus === 404
              ? `Package "${packageId}" was not found.`
              : data.error || "Unable to load package details."
          );
          return;
        }

        const pkg = data.item as AdminPackage;
        setTitle(pkg.title);
        setSlug(pkg.slug);
        setSlugTouched(true);
        setSku(pkg.sku ?? "");
        setCategoryId(pkg.categoryId);
        setStatus(pkg.status);
        setPhotoTag(pkg.photoTag ?? "");
        setPrice(String(pkg.price));
        setMrp(String(pkg.mrp));
        setDuration(pkg.duration || "60–75 mins");
        setSpaceRequired(pkg.spaceRequired || "8ft x 8ft wall");
        setIsFeatured(Boolean(pkg.isFeatured));
        setSameDayEligible(Boolean(pkg.sameDayEligible));
        setDescription(pkg.description || "");
        setHighlightsText((pkg.highlights ?? []).join("\n"));
        setWallSafety(pkg.wallSafety || DEFAULT_WALL_SAFETY);
        setPowerRequired(pkg.powerRequired || DEFAULT_POWER_REQ);
        setRentedItemsNote(pkg.rentedItemsNote || DEFAULT_RENTED_NOTE);

        const loadedGallery = Array.isArray(pkg.gallery) ? pkg.gallery : [];
        setGallery(loadedGallery);
        setCoverImageUrl(pkg.coverImageUrl || loadedGallery[0]?.url || "");
      })
      .catch(() => {
        if (active) setNotFoundError("Network error while loading package.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [adminFetch, mode, packageId]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (mode === "create" && !slugTouched) {
      setSlug(slugifyText(val));
    }
  };

  const uploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.size > 0);
    if (files.length === 0) return;

    setUploadingPhotos(true);
    setError("");
    setPhotoFeedback("");

    const uploadedItems: AdminPackageGalleryImage[] = [];
    const failedNames: string[] = [];

    for (const file of files) {
      const formData = new FormData();
      formData.append("file", file);
      try {
        const res = await adminFetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          failedNames.push(`${file.name} (${data.error || "failed"})`);
          continue;
        }
        const cleanLabel = file.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .trim();
        uploadedItems.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: String(data.url),
          alt: title.trim()
            ? `${title.trim()} — ${cleanLabel || "setup view"}`
            : cleanLabel || "Himnts decoration photo",
          caption: cleanLabel || "Signature Setup Photo",
        });
      } catch {
        failedNames.push(`${file.name} (network error)`);
      }
    }

    if (uploadedItems.length > 0) {
      setGallery((prev) => {
        const merged = [...prev, ...uploadedItems].slice(0, 16);
        return merged;
      });
      setCoverImageUrl((prev) => prev || uploadedItems[0].url);
      setPhotoFeedback(
        `Uploaded ${uploadedItems.length} photo${uploadedItems.length === 1 ? "" : "s"} to gallery.`
      );
    }

    if (failedNames.length > 0) {
      setError(`Some uploads failed: ${failedNames.join("; ")}`);
    }
    setUploadingPhotos(false);
  };

  const handleAddExternalUrl = () => {
    const trimmed = externalImageUrl.trim();
    if (!trimmed) return;
    if (
      !trimmed.startsWith("/") &&
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://")
    ) {
      setError("Image URL must start with https://, http://, or /");
      return;
    }

    const newItem: AdminPackageGalleryImage = {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      url: trimmed,
      alt: title.trim()
        ? `${title.trim()} decoration view`
        : "Himnts decoration setup",
      caption: externalCaption.trim() || `Frame ${gallery.length + 1}`,
    };

    setGallery((prev) => [...prev, newItem].slice(0, 16));
    setCoverImageUrl((prev) => prev || trimmed);
    setExternalImageUrl("");
    setExternalCaption("");
    setError("");
    setPhotoFeedback("Added photo URL to gallery.");
  };

  const moveGalleryItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= gallery.length) return;
    setGallery((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeGalleryItem = (id: string) => {
    const target = gallery.find((item) => item.id === id);
    const next = gallery.filter((item) => item.id !== id);
    setGallery(next);
    if (target && coverImageUrl === target.url) {
      setCoverImageUrl(next[0]?.url || "");
    }
  };

  const updateGalleryMeta = (
    id: string,
    field: "caption" | "alt",
    val: string
  ) => {
    setGallery((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: val } : item))
    );
  };

  const submitPackage = async (overrideStatus?: PackageStatus) => {
    setError("");
    if (!title.trim()) {
      setError("Package title is required.");
      return;
    }

    const effectiveStatus = overrideStatus ?? status;
    const effectiveCover = coverImageUrl.trim() || gallery[0]?.url || "";

    setSaving(true);
    try {
      const payload = {
        id: mode === "edit" ? packageId : undefined,
        title: title.trim(),
        slug: slug.trim() || slugifyText(title),
        sku: sku.trim() || undefined,
        categoryId,
        price: Number(price),
        mrp: Number(mrp),
        duration: duration.trim(),
        spaceRequired: spaceRequired.trim(),
        highlights: highlightsText
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        description: description.trim(),
        coverImageUrl: effectiveCover,
        gallery,
        photoTag: photoTag.trim(),
        wallSafety: wallSafety.trim(),
        powerRequired: powerRequired.trim(),
        rentedItemsNote: rentedItemsNote.trim(),
        status: effectiveStatus,
        isFeatured,
        sameDayEligible,
      };

      const res = await adminFetch("/api/admin/resources/packages", {
        method: mode === "edit" ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save package.");
        return;
      }

      const message =
        mode === "edit"
          ? `Updated "${data.item.title}" (${gallery.length} gallery photos).`
          : `Created package "${data.item.title}".`;
      router.push(`/admin/adm/packages?saved=${encodeURIComponent(message)}`);
    } catch {
      setError("Network error while saving package.");
    } finally {
      setSaving(false);
    }
  };

  const numericPrice = Number(price) || 0;
  const numericMrp = Number(mrp) || 0;
  const discountPct =
    numericMrp > numericPrice && numericMrp > 0
      ? Math.round(((numericMrp - numericPrice) / numericMrp) * 100)
      : 0;
  const inclusionCount = highlightsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 border border-[#111111] bg-white animate-pulse" />
        <div className="h-96 border border-[#111111] bg-white animate-pulse" />
      </div>
    );
  }

  if (notFoundError) {
    return (
      <div className="border-2 border-[#111111] bg-white p-8 space-y-4">
        <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
          [ADM.02 // PACKAGE NOT FOUND]
        </p>
        <p className="text-base font-bold text-[#111111]">{notFoundError}</p>
        <Link
          className="inline-flex h-10 items-center gap-2 border border-[#111111] bg-[#111111] px-4 font-mono text-xs font-bold uppercase text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] transition-colors"
          href="/admin/adm/packages"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          BACK TO PACKAGES
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Top Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs font-bold uppercase">
            <Link
              className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-1 text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
              href="/admin/adm/packages"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              ALL PACKAGES
            </Link>
            <span className="text-[#FF4D00]">
              [ADM.02 //{" "}
              {mode === "edit" ? "EDIT PACKAGE STUDIO" : "CREATE PACKAGE STUDIO"}
              ]
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            {mode === "edit"
              ? title || "EDIT DECORATION PACKAGE"
              : "NEW DECORATION PACKAGE"}
          </h1>
          <p className="text-sm text-zinc-600">
            Configure full catalog metadata, multi-angle photo gallery uploads,
            cover visual selection, pricing, inclusions, and setup specs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {mode === "edit" && slug && (
            <Link
              className="h-11 border border-[#111111] bg-white px-4 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors inline-flex items-center gap-2"
              href={`/package/${slug}`}
              target="_blank"
            >
              <span>PREVIEW STOREFRONT</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            className="h-11 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
            disabled={saving || uploadingPhotos}
            type="button"
            onClick={() => void submitPackage()}
          >
            {saving
              ? "SAVING..."
              : mode === "edit"
                ? "SAVE CHANGES"
                : "CREATE PACKAGE"}
          </button>
        </div>
      </div>

      {error && (
        <div className="border-2 border-[#FF4D00] bg-[#FF4D00]/10 px-4 py-3 font-mono text-xs font-bold uppercase text-[#FF4D00]">
          {error}
        </div>
      )}

      {photoFeedback && (
        <div className="flex items-center gap-2 border border-[#111111] bg-white px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111]">
          <Check className="h-4 w-4 text-[#FF4D00]" />
          <span>{photoFeedback}</span>
        </div>
      )}

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          void submitPackage();
        }}
      >
        {/* SECTION 01: IDENTITY & CLASSIFICATION */}
        <section className="border border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider">
            01 // PACKAGE IDENTITY, SLUG &amp; CLASSIFICATION
          </div>
          <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4">
            <label className="block md:col-span-8">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                PACKAGE TITLE *
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="e.g., Royal Marigold Haldi Ring Backdrop"
                required
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </label>

            <label className="block md:col-span-4">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                STATUS *
              </span>
              <select
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                value={status}
                onChange={(e) => setStatus(e.target.value as PackageStatus)}
              >
                <option value="Active">Active (Live on Storefront)</option>
                <option value="Draft">Draft (Hidden from Public)</option>
                <option value="Archived">Archived</option>
              </select>
            </label>

            <label className="block md:col-span-5">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                URL SLUG (/PACKAGE/...) *
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="royal-marigold-haldi-ring"
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(slugifyText(e.target.value));
                }}
              />
            </label>

            <label className="block md:col-span-4">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                CATEGORY *
              </span>
              <select
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.group})
                  </option>
                ))}
              </select>
            </label>

            <label className="block md:col-span-3">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                SKU / CATALOG CODE
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="e.g., HMT-208"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
              />
            </label>

            <label className="block md:col-span-12">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                CARD PHOTO BADGE TAG (OPTIONAL)
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="e.g., 90-MIN EXPRESS · BESTSELLER"
                type="text"
                value={photoTag}
                onChange={(e) => setPhotoTag(e.target.value)}
              />
            </label>
          </div>
        </section>

        {/* SECTION 02: PHOTO GALLERY & COVER VISUAL MANAGER */}
        <section className="border border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold uppercase tracking-wider">
            <span>
              02 // PHOTO GALLERY &amp; COVER IMAGE STUDIO ({gallery.length}/16)
            </span>
            <span className="text-[#FF4D00]">
              JPG · PNG · WEBP · MAX 5MB EACH
            </span>
          </div>

          <div className="p-5 space-y-5">
            {/* Multi-file Drag & Drop Upload Zone + Preview Cover */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div
                className={`lg:col-span-8 border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-colors ${
                  dragActive
                    ? "border-[#FF4D00] bg-[#FF4D00]/5"
                    : "border-[#111111] bg-[#F9F9F8]"
                }`}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files?.length) {
                    void uploadFiles(e.dataTransfer.files);
                  }
                }}
              >
                <Upload className="h-8 w-8 text-[#FF4D00] mb-3" />
                <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                  {uploadingPhotos
                    ? "UPLOADING GALLERY PHOTOS..."
                    : "DROP MULTIPLE SETUP PHOTOS HERE OR SELECT FILES"}
                </p>
                <p className="mt-1 text-xs text-zinc-600 max-w-md">
                  Upload front views, balloon detailing close-ups, evening glow
                  shots, and neon setups. Up to 16 gallery frames per package.
                </p>

                <label className="mt-4 inline-flex h-10 items-center gap-2 bg-[#111111] px-5 font-mono text-xs font-bold uppercase text-white hover:bg-[#FF4D00] transition-colors cursor-pointer">
                  <ImagePlus className="h-4 w-4" />
                  <span>
                    {uploadingPhotos ? "UPLOADING..." : "UPLOAD PHOTOS"}
                  </span>
                  <input
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    disabled={uploadingPhotos}
                    multiple
                    type="file"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void uploadFiles(e.target.files);
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>

              {/* Primary Cover Image Preview Card */}
              <div className="lg:col-span-4 border border-[#111111] bg-[#F9F9F8] flex flex-col justify-between">
                <div className="border-b border-[#111111] px-3 py-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase">
                  <span>PRIMARY COVER PHOTO</span>
                  <span className="text-[#FF4D00]">CATALOG CARD</span>
                </div>
                <div className="relative aspect-[4/3] bg-white overflow-hidden">
                  {coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      alt={title || "Package cover preview"}
                      className="h-full w-full object-cover"
                      src={coverImageUrl}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-center font-mono text-[11px] uppercase text-zinc-400">
                      NO CUSTOM COVER SELECTED · DEFAULT CATEGORY VISUAL WILL BE USED
                    </div>
                  )}
                  {photoTag && coverImageUrl && (
                    <span className="absolute bottom-0 left-0 bg-[#111111] px-2 py-1 font-mono text-[9px] font-bold uppercase text-white">
                      {photoTag}
                    </span>
                  )}
                </div>
                <div className="border-t border-[#111111] px-3 py-2 flex items-center justify-between gap-2 font-mono text-[10px] uppercase">
                  <span className="truncate text-zinc-600">
                    {coverImageUrl || "Fallback Art"}
                  </span>
                  {coverImageUrl && (
                    <button
                      className="text-[#FF4D00] font-bold hover:underline shrink-0 cursor-pointer"
                      type="button"
                      onClick={() => setCoverImageUrl("")}
                    >
                      CLEAR
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Add by External/Static URL */}
            <div className="border border-[#111111] bg-[#F9F9F8] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
                <Link2 className="h-3.5 w-3.5 text-[#FF4D00]" />
                <span>OR APPEND IMAGE BY HTTPS URL / PATH</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  className="sm:col-span-6 h-10 border border-[#111111] bg-white px-3 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                  placeholder="https://images.unsplash.com/..."
                  type="text"
                  value={externalImageUrl}
                  onChange={(e) => setExternalImageUrl(e.target.value)}
                />
                <input
                  className="sm:col-span-4 h-10 border border-[#111111] bg-white px-3 text-xs text-[#111111] placeholder:text-zinc-400 focus:border-[#FF4D00] focus:outline-none"
                  placeholder="Caption (e.g., Warm Evening Glow)"
                  type="text"
                  value={externalCaption}
                  onChange={(e) => setExternalCaption(e.target.value)}
                />
                <button
                  className="sm:col-span-2 h-10 bg-[#111111] px-3 font-mono text-[11px] font-bold uppercase text-white hover:bg-[#FF4D00] transition-colors cursor-pointer"
                  type="button"
                  onClick={handleAddExternalUrl}
                >
                  ADD URL
                </button>
              </div>
            </div>

            {/* Gallery Cards Grid */}
            {gallery.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {gallery.map((photo, index) => {
                  const isCover = coverImageUrl === photo.url;
                  return (
                    <div
                      key={photo.id}
                      className={`border ${
                        isCover
                          ? "border-2 border-[#FF4D00]"
                          : "border-[#111111]"
                      } bg-white flex flex-col`}
                    >
                      <div className="relative aspect-[4/3] border-b border-[#111111] bg-[#F9F9F8] overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          alt={photo.alt}
                          className="h-full w-full object-cover"
                          src={photo.url}
                        />
                        <span className="absolute left-0 top-0 bg-[#111111] px-2 py-1 font-mono text-[10px] font-bold text-white">
                          FRAME 0{index + 1}
                        </span>
                        {isCover && (
                          <span className="absolute right-0 top-0 bg-[#FF4D00] px-2 py-1 font-mono text-[10px] font-bold uppercase text-white">
                            COVER
                          </span>
                        )}
                      </div>

                      <div className="p-3 space-y-2.5 flex-1">
                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                            FRAME CAPTION
                          </span>
                          <input
                            className="mt-0.5 h-8 w-full border border-[#D4D4D8] bg-[#F9F9F8] px-2.5 text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                            type="text"
                            value={photo.caption}
                            onChange={(e) =>
                              updateGalleryMeta(photo.id, "caption", e.target.value)
                            }
                          />
                        </label>
                        <label className="block">
                          <span className="font-mono text-[10px] font-bold uppercase text-zinc-500">
                            SEO ALT DESCRIPTION
                          </span>
                          <input
                            className="mt-0.5 h-8 w-full border border-[#D4D4D8] bg-[#F9F9F8] px-2.5 text-xs text-[#111111] focus:border-[#111111] focus:bg-white focus:outline-none"
                            type="text"
                            value={photo.alt}
                            onChange={(e) =>
                              updateGalleryMeta(photo.id, "alt", e.target.value)
                            }
                          />
                        </label>
                      </div>

                      <div className="border-t border-[#111111] grid grid-cols-4 divide-x divide-[#111111]">
                        <button
                          className={`col-span-2 h-9 inline-flex items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                            isCover
                              ? "bg-[#FF4D00] text-white"
                              : "bg-white text-[#111111] hover:bg-[#111111] hover:text-white"
                          }`}
                          type="button"
                          onClick={() => setCoverImageUrl(photo.url)}
                        >
                          <Star className="h-3 w-3" />
                          <span>{isCover ? "COVER" : "SET COVER"}</span>
                        </button>
                        <div className="grid grid-cols-2 divide-x divide-[#111111]">
                          <button
                            aria-label="Move frame left"
                            className="h-9 inline-flex items-center justify-center bg-white text-[#111111] hover:bg-[#F9F9F8] disabled:opacity-30 cursor-pointer"
                            disabled={index === 0}
                            type="button"
                            onClick={() => moveGalleryItem(index, -1)}
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            aria-label="Move frame right"
                            className="h-9 inline-flex items-center justify-center bg-white text-[#111111] hover:bg-[#F9F9F8] disabled:opacity-30 cursor-pointer"
                            disabled={index === gallery.length - 1}
                            type="button"
                            onClick={() => moveGalleryItem(index, 1)}
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          aria-label="Remove frame"
                          className="h-9 inline-flex items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => removeGalleryItem(photo.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 03: PRICING, TIMING & VISIBILITY */}
        <section className="border border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>03 // PRICING, DURATION &amp; STOREFRONT FLAGS</span>
            {discountPct > 0 && (
              <span className="text-[#FF4D00]">
                SAVE {discountPct}% ({formatINR(numericPrice)} VS{" "}
                {formatINR(numericMrp)})
              </span>
            )}
          </div>
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                SELLING PRICE (₹) *
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                min={99}
                required
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                STRIKE-THROUGH MRP (₹) *
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
                min={99}
                required
                type="number"
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                SETUP DURATION *
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="e.g., 60–75 mins"
                required
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                SPACE REQUIRED *
              </span>
              <input
                className="mt-1 h-11 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="e.g., 8ft x 8ft wall"
                required
                type="text"
                value={spaceRequired}
                onChange={(e) => setSpaceRequired(e.target.value)}
              />
            </label>

            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-6 border-t border-[#111111] pt-4 font-mono text-xs uppercase text-[#111111]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  checked={isFeatured}
                  className="h-4 w-4 accent-[#FF4D00]"
                  type="checkbox"
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <span>FEATURE ON HOME SHOWCASE GRID</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  checked={sameDayEligible}
                  className="h-4 w-4 accent-[#FF4D00]"
                  type="checkbox"
                  onChange={(e) => setSameDayEligible(e.target.checked)}
                />
                <span>90-MIN SAME-DAY EXPRESS ELIGIBLE</span>
              </label>
            </div>
          </div>
        </section>

        {/* SECTION 04: INCLUSIONS & TECHNICAL SPECS */}
        <section className="border border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
            <span>04 // DESCRIPTION, INCLUSIONS &amp; PDP TECH SPECS</span>
            <span className="text-[#FF4D00]">
              {inclusionCount} INCLUSION ITEMS
            </span>
          </div>
          <div className="p-5 space-y-4">
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                SHORT EDITORIAL DESCRIPTION *
              </span>
              <textarea
                className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                placeholder="Describe ideal occasion setting, aesthetic palette, materials, and room suitability..."
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                WHAT&apos;S INCLUDED (ONE BULLET ITEM PER LINE, UP TO 8) *
              </span>
              <textarea
                className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs leading-relaxed text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                rows={6}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#111111] pt-4">
              <label className="block">
                <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                  WALL SAFETY NOTE
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-2.5 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  rows={3}
                  value={wallSafety}
                  onChange={(e) => setWallSafety(e.target.value)}
                />
              </label>

              <label className="block">
                <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                  POWER SOCKET REQUIREMENT
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-2.5 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  rows={3}
                  value={powerRequired}
                  onChange={(e) => setPowerRequired(e.target.value)}
                />
              </label>

              <label className="block">
                <span className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                  RENTED VS KEEPSAKE PROPS
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-2.5 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  rows={3}
                  value={rentedItemsNote}
                  onChange={(e) => setRentedItemsNote(e.target.value)}
                />
              </label>
            </div>
          </div>
        </section>

        {/* Footer Submit Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[#111111] bg-white p-4">
          <Link
            className="inline-flex h-11 items-center border border-[#111111] bg-white px-5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F9F9F8] transition-colors"
            href="/admin/adm/packages"
          >
            CANCEL &amp; BACK
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <button
              className="h-11 border border-[#111111] bg-[#F9F9F8] px-5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
              disabled={saving || uploadingPhotos}
              type="button"
              onClick={() => void submitPackage("Draft")}
            >
              SAVE AS DRAFT
            </button>
            <button
              className="h-11 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
              disabled={saving || uploadingPhotos}
              type="submit"
            >
              {saving
                ? "SAVING..."
                : mode === "edit"
                  ? "SAVE PACKAGE UPDATES"
                  : "CREATE & PUBLISH PACKAGE"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
