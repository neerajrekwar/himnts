"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";

import type { AdminBlogPost, BlogStatus } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

interface BlogFormState {
  id?: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  seoTitle: string;
  seoDescription: string;
  status: BlogStatus;
  publishedAt: string;
}

const EMPTY_BLOG: BlogFormState = {
  title: "",
  slug: "",
  category: "Wedding",
  author: "Himnts Editorial Desk",
  excerpt: "",
  content: "",
  coverImageUrl: "",
  seoTitle: "",
  seoDescription: "",
  status: "Draft",
  publishedAt: new Date().toISOString().slice(0, 10),
};

export function BlogsManager() {
  const { adminFetch } = useAdminAuth();
  const [items, setItems] = useState<AdminBlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | BlogStatus>("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"write" | "preview">("write");
  const [form, setForm] = useState<BlogFormState>(EMPTY_BLOG);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminBlogPost | null>(null);

  const loadData = useCallback(async () => {
    const res = await adminFetch("/api/admin/resources/blogs");
    if (res.ok) {
      const data = await res.json();
      setItems(data.items ?? []);
    }
    setLoading(false);
  }, [adminFetch]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/resources/blogs")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setItems(data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((post) => {
      const matchesQ =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "All" || post.status === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [items, search, statusFilter]);

  const openCreate = () => {
    setForm({
      ...EMPTY_BLOG,
      publishedAt: new Date().toISOString().slice(0, 10),
    });
    setEditorMode("write");
    setError("");
    setModalOpen(true);
  };

  const openEdit = (post: AdminBlogPost) => {
    setForm({
      id: post.id,
      title: post.title,
      slug: post.slug,
      category: post.category,
      author: post.author,
      excerpt: post.excerpt,
      content: post.content,
      coverImageUrl: post.coverImageUrl,
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      status: post.status,
      publishedAt: post.publishedAt,
    });
    setEditorMode("write");
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await adminFetch("/api/admin/resources/blogs", {
        method: form.id ? "PUT" : "POST",
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save blog post.");
        return;
      }
      setModalOpen(false);
      setFeedback(
        form.id
          ? `Updated blog post "${data.item.title}".`
          : `Created blog post "${data.item.title}".`
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPublish = async (post: AdminBlogPost) => {
    const nextStatus: BlogStatus =
      post.status === "Published" ? "Draft" : "Published";
    const res = await adminFetch("/api/admin/resources/blogs", {
      method: "PUT",
      body: JSON.stringify({ id: post.id, status: nextStatus }),
    });
    if (res.ok) {
      await loadData();
    }
  };

  const handleDelete = async (post: AdminBlogPost) => {
    const res = await adminFetch(
      `/api/admin/resources/blogs?id=${encodeURIComponent(post.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setDeleteTarget(null);
      setFeedback(`Deleted blog post "${post.title}".`);
      await loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#111111] pb-5">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [ADM.04 // EDITORIAL CMS]
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
            BLOG POSTINGS
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Publish celebration guides, Haldi/Mehendi styling tips, and SEO
            articles to drive organic discovery.
          </p>
        </div>
        <button
          className="h-11 bg-[#FF4D00] px-5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
          type="button"
          onClick={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>NEW BLOG POST</span>
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between border border-[#111111] bg-white px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111]">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-[#FF4D00]" />
            {feedback}
          </span>
          <button
            className="text-zinc-500 hover:text-[#111111] cursor-pointer"
            type="button"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="grid grid-cols-1 md:grid-cols-12 border border-[#111111] bg-white divide-y md:divide-y-0 md:divide-x divide-[#111111]">
        <div className="relative md:col-span-7">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            aria-label="Search blog posts"
            className="h-11 w-full bg-white pl-10 pr-4 font-mono text-xs text-[#111111] placeholder:text-zinc-400 focus:bg-[#F9F9F8] focus:outline-none"
            placeholder="SEARCH POSTS BY TITLE, CATEGORY, OR AUTHOR..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="md:col-span-5 flex items-stretch divide-x divide-[#111111]">
          {(["All", "Published", "Draft", "Scheduled"] as const).map((status) => (
            <button
              key={status}
              className={`flex-1 h-11 px-2 font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
              }`}
              type="button"
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Blog Table */}
      <div className="border border-[#111111] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#111111] bg-[#111111] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                <th className="px-4 py-3.5 border-r border-zinc-800">ARTICLE</th>
                <th className="px-4 py-3.5 border-r border-zinc-800">CATEGORY</th>
                <th className="px-4 py-3.5 border-r border-zinc-800">
                  AUTHOR &amp; DATE
                </th>
                <th className="px-4 py-3.5 border-r border-zinc-800">STATUS</th>
                <th className="px-4 py-3.5 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#111111]">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-4" colSpan={5}>
                      <div className="h-4 w-full bg-zinc-200" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-12 text-center font-mono text-xs uppercase text-zinc-500"
                    colSpan={5}
                  >
                    NO BLOG POSTS FOUND.
                  </td>
                </tr>
              ) : (
                filtered.map((post) => (
                  <tr
                    key={post.id}
                    className="hover:bg-[#F9F9F8] transition-colors"
                  >
                    <td className="px-4 py-4 border-r border-[#D4D4D8] max-w-md">
                      <p className="font-bold uppercase tracking-tight text-[#111111]">
                        {post.title}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600 line-clamp-1">
                        {post.excerpt}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-zinc-500">
                        /blog/{post.slug} · {post.readTime}
                      </p>
                    </td>
                    <td className="px-4 py-4 border-r border-[#D4D4D8] whitespace-nowrap">
                      <span className="border border-[#111111] bg-[#F9F9F8] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#111111]">
                        {post.category}
                      </span>
                    </td>
                    <td className="px-4 py-4 border-r border-[#D4D4D8] whitespace-nowrap text-xs">
                      <p className="font-bold text-[#111111]">{post.author}</p>
                      <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                        {post.publishedAt}
                      </p>
                    </td>
                    <td className="px-4 py-4 border-r border-[#D4D4D8] whitespace-nowrap">
                      <button
                        className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer ${
                          post.status === "Published"
                            ? "bg-[#111111] text-white hover:bg-[#FF4D00]"
                            : post.status === "Scheduled"
                              ? "border border-[#111111] bg-[#F9F9F8] text-[#111111]"
                              : "border border-[#FF4D00] text-[#FF4D00] hover:bg-[#FF4D00] hover:text-white"
                        }`}
                        title="Toggle Published / Draft"
                        type="button"
                        onClick={() => void handleQuickPublish(post)}
                      >
                        {post.status}
                      </button>
                    </td>
                    <td className="px-4 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex border border-[#111111] divide-x divide-[#111111]">
                        <button
                          aria-label={`Edit ${post.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#111111] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => openEdit(post)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${post.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center bg-white text-[#111111] hover:bg-[#FF4D00] hover:text-white cursor-pointer"
                          type="button"
                          onClick={() => setDeleteTarget(post)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Blog Create / Edit Modal */}
      {modalOpen && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-3xl border-2 border-[#111111] bg-white text-[#111111]">
            <div className="flex items-center justify-between border-b border-[#111111] bg-[#111111] text-white px-6 py-4">
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider">
                {form.id ? "EDIT BLOG POST" : "WRITE NEW BLOG POST"}
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-8 w-8 items-center justify-center border border-zinc-700 text-white hover:bg-[#FF4D00] hover:border-[#FF4D00] cursor-pointer"
                type="button"
                onClick={() => setModalOpen(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="max-h-[82vh] overflow-y-auto p-6 space-y-4"
              onSubmit={handleSave}
            >
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  HEADLINE / TITLE *
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  placeholder="e.g., 10 Intimate Home Haldi Backdrop Ideas for 2026"
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    CATEGORY
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="Wedding, Birthdays, Corporate"
                    type="text"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    AUTHOR
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="text"
                    value={form.author}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, author: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    STATUS
                  </span>
                  <select
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as BlogStatus,
                      }))
                    }
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                    <option value="Scheduled">Scheduled</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  EXCERPT / SUMMARY
                </span>
                <textarea
                  className="mt-1 w-full border border-[#111111] bg-[#F9F9F8] p-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  placeholder="Short 1-2 sentence summary shown on blog cards..."
                  rows={2}
                  value={form.excerpt}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, excerpt: e.target.value }))
                  }
                />
              </label>

              {/* Write / Preview Content Area */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    ARTICLE BODY
                  </span>
                  <div className="inline-flex border border-[#111111] divide-x divide-[#111111] font-mono text-[10px] font-bold uppercase">
                    <button
                      className={`px-3 py-1 cursor-pointer ${
                        editorMode === "write"
                          ? "bg-[#111111] text-white"
                          : "bg-white text-[#111111]"
                      }`}
                      type="button"
                      onClick={() => setEditorMode("write")}
                    >
                      WRITE
                    </button>
                    <button
                      className={`inline-flex items-center gap-1 px-3 py-1 cursor-pointer ${
                        editorMode === "preview"
                          ? "bg-[#111111] text-white"
                          : "bg-white text-[#111111]"
                      }`}
                      type="button"
                      onClick={() => setEditorMode("preview")}
                    >
                      <Eye className="h-3 w-3" />
                      PREVIEW
                    </button>
                  </div>
                </div>

                {editorMode === "write" ? (
                  <textarea
                    className="w-full border border-[#111111] bg-[#F9F9F8] p-3.5 text-sm leading-relaxed text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="Write your full article paragraphs here..."
                    rows={7}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                  />
                ) : (
                  <div className="min-h-[180px] border border-[#111111] bg-[#F9F9F8] p-4 space-y-3 text-sm leading-relaxed text-[#111111]">
                    {form.content.trim() ? (
                      form.content
                        .split(/\n\s*\n/)
                        .map((para, idx) => <p key={idx}>{para}</p>)
                    ) : (
                      <p className="font-mono text-xs uppercase text-zinc-500">
                        NOTHING TO PREVIEW YET. SWITCH TO WRITE TO DRAFT YOUR
                        POST.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* SEO Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-[#111111] pt-4">
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    SEO META TITLE
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="Auto-filled from headline if blank"
                    type="text"
                    value={form.seoTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seoTitle: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    PUBLISH DATE
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    type="date"
                    value={form.publishedAt}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        publishedAt: e.target.value,
                      }))
                    }
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                    SEO META DESCRIPTION
                  </span>
                  <input
                    className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    placeholder="Concise search snippet (max 160 characters)"
                    type="text"
                    value={form.seoDescription}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        seoDescription: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              {error && (
                <p className="border border-[#FF4D00] bg-[#FF4D00]/10 px-3.5 py-2 font-mono text-xs font-bold text-[#FF4D00]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#111111] pt-4">
                <button
                  className="h-10 border border-[#111111] bg-white px-5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F9F9F8] cursor-pointer"
                  type="button"
                  onClick={() => setModalOpen(false)}
                >
                  CANCEL
                </button>
                <button
                  className="h-10 bg-[#FF4D00] px-6 font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] disabled:opacity-50 cursor-pointer"
                  disabled={saving}
                  type="submit"
                >
                  {saving ? "SAVING..." : form.id ? "UPDATE POST" : "SAVE POST"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
        >
          <div className="w-full max-w-md border-2 border-[#111111] bg-white">
            <div className="bg-[#111111] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider">
              DELETE BLOG POST
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-zinc-700">
                Permanently remove{" "}
                <strong className="uppercase text-[#111111]">
                  {deleteTarget.title}
                </strong>
                ?
              </p>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  className="h-10 border border-[#111111] bg-white px-4 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F9F9F8] cursor-pointer"
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                >
                  CANCEL
                </button>
                <button
                  className="h-10 bg-[#FF4D00] px-4 font-mono text-xs font-bold uppercase text-white hover:bg-[#111111] cursor-pointer"
                  type="button"
                  onClick={() => void handleDelete(deleteTarget)}
                >
                  DELETE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
