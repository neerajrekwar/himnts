"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Search, Star, Trash2, X } from "lucide-react";

import type { CustomerReview } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

export function ReviewsManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [editing, setEditing] = useState<CustomerReview | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/reviews");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/reviews")
      .then(async (res) => {
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (active) setItems(data.items ?? []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  const startEdit = (rev: CustomerReview) => {
    setEditing(rev);
    setRating(rev.rating);
    setTitle(rev.title);
    setComment(rev.comment);
    setNeighborhood(rev.neighborhood);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const res = await adminFetch("/api/admin/resources/reviews", {
      method: "PUT",
      body: JSON.stringify({
        id: editing.id,
        rating,
        title,
        comment,
        neighborhood,
      }),
    });
    setSaving(false);
    if (res.ok) {
      setEditing(null);
      setFeedback("Review updated.");
      await loadData();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await adminFetch(
      `/api/admin/resources/reviews?id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setConfirmDeleteId(null);
      setFeedback("Review deleted.");
      await loadData();
    }
  };

  const filtered = items.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [r.customerName, r.packageTitle, r.title, r.comment, r.neighborhood]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="border-b border-[#111111] pb-5">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
          [ADM.09 // CUSTOMER FEEDBACK MODERATION]
        </p>
        <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
          VERIFIED CUSTOMER REVIEWS
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Inspect, edit, or delete customer reviews submitted from{" "}
          <code>/u/[username]/reviews</code>.
        </p>
      </div>

      {feedback && (
        <div className="border border-[#111111] bg-white px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111]">
          {feedback}
        </div>
      )}

      <div className="relative border border-[#111111] bg-white">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <input
          className="h-11 w-full bg-transparent pl-10 pr-4 font-mono text-xs uppercase text-[#111111] placeholder:text-zinc-400 focus:outline-none"
          placeholder="SEARCH CUSTOMER, PACKAGE, OR REVIEW TEXT..."
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="border border-[#111111] bg-white p-10 text-center font-mono text-xs uppercase text-zinc-500">
          LOADING REVIEWS...
        </div>
      ) : filtered.length === 0 ? (
        <div className="border border-[#111111] bg-white p-10 text-center font-mono text-xs uppercase text-zinc-500">
          NO REVIEWS FOUND.
        </div>
      ) : (
        <div className="border border-[#111111] bg-white divide-y divide-[#111111]">
          {filtered.map((rev) => (
            <div
              key={rev.id}
              className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase">
                  <span className="inline-flex items-center gap-1 bg-[#111111] text-white px-2 py-0.5">
                    <Star className="h-3 w-3 fill-[#FF4D00] text-[#FF4D00]" />
                    {rev.rating}.0
                  </span>
                  <span className="text-[#FF4D00]">{rev.packageTitle}</span>
                  {rev.orderId && (
                    <span className="border border-[#111111] px-2 py-0.5 text-[10px]">
                      {rev.orderId}
                    </span>
                  )}
                </div>
                <h2 className="text-base font-black uppercase tracking-tight">
                  {rev.title}
                </h2>
                <p className="text-sm text-zinc-700">{rev.comment}</p>
                <p className="font-mono text-[11px] uppercase text-zinc-500">
                  BY {rev.customerName} (@{rev.username}) · {rev.neighborhood}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  className="inline-flex h-8 items-center gap-1 border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-[10px] font-bold uppercase hover:bg-[#111111] hover:text-white cursor-pointer"
                  type="button"
                  onClick={() => startEdit(rev)}
                >
                  <Pencil className="h-3 w-3" />
                  <span>EDIT</span>
                </button>
                {confirmDeleteId === rev.id ? (
                  <div className="flex items-center border border-[#111111] divide-x divide-[#111111]">
                    <button
                      className="h-8 px-2.5 bg-[#FF4D00] text-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      type="button"
                      onClick={() => void handleDelete(rev.id)}
                    >
                      CONFIRM DELETE
                    </button>
                    <button
                      className="h-8 px-2.5 bg-white font-mono text-[10px] font-bold uppercase cursor-pointer"
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                    >
                      CANCEL
                    </button>
                  </div>
                ) : (
                  <button
                    aria-label={`Delete review ${rev.title}`}
                    className="inline-flex h-8 items-center gap-1 border border-[#111111] bg-white px-3 font-mono text-[10px] font-bold uppercase text-[#FF4D00] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                    type="button"
                    onClick={() => setConfirmDeleteId(rev.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>DELETE</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
        >
          <div className="w-full max-w-md border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-5 py-3.5">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider">
                MODERATE REVIEW
              </h2>
              <button
                aria-label="Close modal"
                className="h-7 w-7 inline-flex items-center justify-center border border-zinc-700 hover:bg-[#FF4D00] cursor-pointer"
                type="button"
                onClick={() => setEditing(null)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form className="p-5 space-y-3.5" onSubmit={handleSaveEdit}>
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase">
                  RATING (1–5)
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm"
                  max={5}
                  min={1}
                  type="number"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                />
              </label>
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase">
                  HEADLINE
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm"
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase">
                  NEIGHBORHOOD
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm"
                  type="text"
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                />
              </label>
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase">
                  COMMENT
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 text-sm"
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  className="h-10 border border-[#111111] px-4 font-mono text-xs font-bold uppercase cursor-pointer"
                  type="button"
                  onClick={() => setEditing(null)}
                >
                  CANCEL
                </button>
                <button
                  className="h-10 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] cursor-pointer disabled:opacity-50"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "SAVING..." : "SAVE CHANGES"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
