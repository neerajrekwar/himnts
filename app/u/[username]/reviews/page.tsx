"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Pencil, Star, Trash2, X } from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import type { CustomerReview } from "@/lib/admin-types";

interface PackageOption {
  id: string;
  title: string;
  categoryName: string;
}

interface BookingRef {
  orderId: string;
  packageTitle: string;
  eventDate: string;
  area: string;
}

export default function UserReviewsPage() {
  const { authFetch } = useRoleAuth();

  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [bookings, setBookings] = useState<BookingRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [banner, setBanner] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [packageTitle, setPackageTitle] = useState("");
  const [orderId, setOrderId] = useState("");
  const [rating, setRating] = useState(5);
  const [neighborhood, setNeighborhood] = useState("");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadReviews = useCallback(async () => {
    setError("");
    try {
      const res = await authFetch("/api/user/reviews");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load reviews.");
        return;
      }
      const nextReviews = Array.isArray(data.reviews) ? data.reviews : [];
      const nextPkgs = Array.isArray(data.reviewablePackages)
        ? data.reviewablePackages
        : [];
      const nextBookings = Array.isArray(data.userBookings)
        ? data.userBookings
        : [];

      setReviews(nextReviews);
      setPackages(nextPkgs);
      setBookings(nextBookings);
      if (nextPkgs.length > 0) {
        setPackageTitle((prev) => prev || nextPkgs[0].title);
      }
    } catch {
      setError("Network error while loading reviews.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    authFetch("/api/user/reviews")
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Unable to load reviews.");
          return;
        }
        const nextReviews = Array.isArray(data.reviews) ? data.reviews : [];
        const nextPkgs = Array.isArray(data.reviewablePackages)
          ? data.reviewablePackages
          : [];
        const nextBookings = Array.isArray(data.userBookings)
          ? data.userBookings
          : [];

        setReviews(nextReviews);
        setPackages(nextPkgs);
        setBookings(nextBookings);
        if (nextPkgs.length > 0) {
          setPackageTitle((prev) => prev || nextPkgs[0].title);
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading reviews.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch]);

  const resetForm = () => {
    setEditingId(null);
    setOrderId("");
    setRating(5);
    setNeighborhood("");
    setTitle("");
    setComment("");
    setError("");
    if (packages.length > 0) {
      setPackageTitle(packages[0].title);
    }
  };

  const startEdit = (rev: CustomerReview) => {
    setEditingId(rev.id);
    setPackageTitle(rev.packageTitle);
    setOrderId(rev.orderId || "");
    setRating(rev.rating);
    setNeighborhood(rev.neighborhood);
    setTitle(rev.title);
    setComment(rev.comment);
    setError("");
    setBanner("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBanner("");

    setSubmitting(true);
    try {
      const res = await authFetch("/api/user/reviews", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          packageTitle,
          orderId,
          rating,
          neighborhood,
          title,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save review.");
        return;
      }
      setBanner(
        editingId
          ? "REVIEW UPDATED SUCCESSFULLY."
          : "VERIFIED REVIEW PUBLISHED TO YOUR CELEBRATION RECORD."
      );
      resetForm();
      await loadReviews();
    } catch {
      setError("Network error while saving review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    setBanner("");
    try {
      const res = await authFetch(
        `/api/user/reviews?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Unable to delete review.");
        return;
      }
      if (editingId === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setBanner("REVIEW DELETED.");
      await loadReviews();
    } catch {
      setError("Network error while deleting review.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
      {/* Left 7 Columns: Submitted Reviews */}
      <section className="lg:col-span-7 lg:border-r border-[#111111] flex flex-col">
        <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
          YOUR CELEBRATION REVIEWS ({reviews.length})
        </div>

        {loading ? (
          <div className="p-8 font-mono text-xs uppercase text-zinc-500">
            LOADING YOUR REVIEWS...
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-10 bg-white space-y-3">
            <p className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
              [0 REVIEWS POSTED YET]
            </p>
            <h2 className="text-2xl font-black uppercase tracking-tight">
              SHARE YOUR STYLING EXPERIENCE
            </h2>
            <p className="text-sm text-zinc-600 max-w-md">
              Rate punctuality, wall-safety, and balloon styling quality using
              the form on the right.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#111111] bg-white">
            {reviews.map((rev) => (
              <article key={rev.id} className="p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-0.5 text-[#FF4D00]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-[#FF4D00]" />
                      ))}
                    </div>
                    <span className="font-mono text-xs font-bold uppercase text-[#111111]">
                      {rev.rating}.0 / 5.0
                    </span>
                    {rev.orderId && (
                      <span className="bg-[#111111] text-white px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                        {rev.orderId}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      className="inline-flex items-center gap-1 border border-[#111111] bg-[#F9F9F8] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                      type="button"
                      onClick={() => startEdit(rev)}
                    >
                      <Pencil className="h-3 w-3" />
                      <span>EDIT</span>
                    </button>

                    {confirmDeleteId === rev.id ? (
                      <div className="flex items-center border border-[#111111] divide-x divide-[#111111]">
                        <button
                          className="px-2.5 py-1 bg-[#FF4D00] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                          type="button"
                          onClick={() => void handleDelete(rev.id)}
                        >
                          CONFIRM DELETE
                        </button>
                        <button
                          className="px-2.5 py-1 bg-white text-[#111111] font-mono text-[10px] font-bold uppercase cursor-pointer"
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          CANCEL
                        </button>
                      </div>
                    ) : (
                      <button
                        aria-label={`Delete review ${rev.title}`}
                        className="inline-flex items-center gap-1 border border-[#111111] bg-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#FF4D00] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                        type="button"
                        onClick={() => setConfirmDeleteId(rev.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>DELETE</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[11px] font-bold uppercase text-[#FF4D00]">
                    {rev.packageTitle} · {rev.neighborhood}
                  </p>
                  <h3 className="mt-1 text-lg font-black uppercase tracking-tight">
                    {rev.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-zinc-700 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>

                <p className="font-mono text-[10px] uppercase text-zinc-400">
                  POSTED ON{" "}
                  {new Date(rev.createdAt).toLocaleDateString("en-IN")}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Right 5 Columns: Write / Edit Review Form */}
      <section className="lg:col-span-5 bg-white border-t lg:border-t-0 border-[#111111]">
        <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
          <span>{editingId ? "EDIT REVIEW" : "SUBMIT VERIFIED REVIEW"}</span>
          {editingId && (
            <button
              className="inline-flex items-center gap-1 text-[#FF4D00] hover:text-white cursor-pointer"
              type="button"
              onClick={resetForm}
            >
              <X className="h-3.5 w-3.5" />
              <span>CANCEL EDIT</span>
            </button>
          )}
        </div>

        <form className="p-6 space-y-4" onSubmit={handleSubmit}>
          {banner && (
            <div className="border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs font-bold text-[#111111] flex items-center gap-2">
              <Check className="h-4 w-4 text-[#FF4D00] shrink-0" />
              <span>{banner}</span>
            </div>
          )}

          {error && (
            <div className="border border-[#FF4D00] bg-[#FF4D00]/10 p-3 font-mono text-xs font-bold text-[#FF4D00]">
              {error}
            </div>
          )}

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="rev-pkg"
            >
              DECORATION PACKAGE *
            </label>
            <select
              className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs font-bold uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="rev-pkg"
              value={packageTitle}
              onChange={(e) => setPackageTitle(e.target.value)}
            >
              {packages.map((p) => (
                <option key={p.id} value={p.title}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {bookings.length > 0 && (
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="rev-order"
              >
                LINK TO BOOKING (OPTIONAL)
              </label>
              <select
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="rev-order"
                value={orderId}
                onChange={(e) => {
                  const chosen = e.target.value;
                  setOrderId(chosen);
                  const matched = bookings.find((b) => b.orderId === chosen);
                  if (matched) {
                    setPackageTitle(matched.packageTitle);
                    setNeighborhood(matched.area);
                  }
                }}
              >
                <option value="">Select a completed booking (optional)</option>
                {bookings.map((b) => (
                  <option key={b.orderId} value={b.orderId}>
                    {b.orderId} — {b.packageTitle} ({b.eventDate})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <span className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5">
              STAR RATING *
            </span>
            <div className="grid grid-cols-5 border border-[#111111] divide-x divide-[#111111]">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  aria-pressed={rating === score}
                  className={`h-11 font-mono text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    rating === score
                      ? "bg-[#111111] text-white"
                      : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                  }`}
                  type="button"
                  onClick={() => setRating(score)}
                >
                  <span>{score}</span>
                  <Star
                    className={`h-3.5 w-3.5 ${
                      rating >= score
                        ? "fill-[#FF4D00] text-[#FF4D00]"
                        : "text-zinc-400"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="rev-area"
            >
              NEIGHBORHOOD / CITY
            </label>
            <input
              className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="rev-area"
              placeholder="e.g. Dwarka Sector 12, New Delhi"
              type="text"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
            />
          </div>

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="rev-title"
            >
              REVIEW HEADLINE *
            </label>
            <input
              className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="rev-title"
              minLength={3}
              placeholder="Punctual crew & wall-safe tape"
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label
              className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
              htmlFor="rev-comment"
            >
              YOUR FEEDBACK *
            </label>
            <textarea
              className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
              id="rev-comment"
              minLength={10}
              placeholder="Share how the setup looked, arrival timing, and dismantle experience..."
              required
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          <div className="flex items-stretch gap-3">
            {(editingId || title || comment || neighborhood) && (
              <button
                className="h-12 px-5 border border-[#111111] bg-white font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                type="button"
                onClick={resetForm}
              >
                {editingId ? "CANCEL" : "CLEAR"}
              </button>
            )}
            <button
              className="flex-1 flex h-12 items-center justify-center rounded-none bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
              disabled={submitting}
              type="submit"
            >
              {submitting
                ? "SAVING REVIEW..."
                : editingId
                  ? "SAVE UPDATED REVIEW →"
                  : "PUBLISH VERIFIED REVIEW →"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
