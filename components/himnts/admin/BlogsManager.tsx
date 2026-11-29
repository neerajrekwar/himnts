"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@heroui/react";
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#F3DE8A]">Editorial CMS</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
            Blog Postings
          </h1>
          <p className="mt-1 text-sm text-[#B5B6CA]">
            Publish celebration guides, Haldi/Mehendi styling tips, and SEO
            articles to drive organic discovery.
          </p>
        </div>
        <Button
          className="h-10 rounded-xl bg-[#EB9486] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          onPress={openCreate}
        >
          <Plus className="h-4 w-4" />
          <span>New Blog Post</span>
        </Button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" />
            {feedback}
          </span>
          <button
            className="text-emerald-200 hover:text-white cursor-pointer"
            type="button"
            onClick={() => setFeedback(null)}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A3A4BA]" />
          <input
            aria-label="Search blog posts"
            className="h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#323347] pl-10 pr-4 text-sm text-[#F9F8F8] placeholder:text-[#7E7F9A] focus:border-[#F3DE8A] focus:outline-none"
            placeholder="Search posts by title, category, or author..."
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-[#7E7F9A]/30 bg-[#323347] p-1">
          {(["All", "Published", "Draft", "Scheduled"] as const).map((status) => (
            <button
              key={status}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === status
                  ? "bg-[#7E7F9A]/25 text-[#F9F8F8]"
                  : "text-[#B5B6CA] hover:text-[#F9F8F8]"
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
      <div className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#7E7F9A]/30 bg-[#1F202E] text-[11px] font-semibold uppercase tracking-wider text-[#B5B6CA]">
                <th className="px-5 py-3.5">Article</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Author &amp; Date</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#7E7F9A]/25">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-5 py-4" colSpan={5}>
                      <div className="h-4 w-full rounded bg-[#323347]" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    className="px-5 py-12 text-center text-sm text-[#B5B6CA]"
                    colSpan={5}
                  >
                    No blog posts found.
                  </td>
                </tr>
              ) : (
                filtered.map((post) => (
                  <tr
                    key={post.id}
                    className="transition-colors hover:bg-[#1F202E]"
                  >
                    <td className="px-5 py-4 max-w-md">
                      <p className="font-semibold text-[#F9F8F8]">
                        {post.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#B5B6CA] line-clamp-1">
                        {post.excerpt}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#A3A4BA]">
                        /blog/{post.slug} · {post.readTime}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs font-medium text-[#F3DE8A]">
                      {post.category}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-xs">
                      <p className="text-[#DFDFE8]">{post.author}</p>
                      <p className="font-mono text-[11px] text-[#A3A4BA] tabular-nums">
                        {post.publishedAt}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        className={`text-xs font-semibold cursor-pointer hover:underline ${
                          post.status === "Published"
                            ? "text-emerald-400"
                            : post.status === "Scheduled"
                              ? "text-sky-400"
                              : "text-[#F3DE8A]"
                        }`}
                        title="Toggle Published / Draft"
                        type="button"
                        onClick={() => void handleQuickPublish(post)}
                      >
                        {post.status}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          aria-label={`Edit ${post.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#DFDFE8] hover:border-[#F3DE8A] hover:text-[#F9F8F8] cursor-pointer"
                          type="button"
                          onClick={() => openEdit(post)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          aria-label={`Delete ${post.title}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:border-[#EB9486] hover:text-[#EB9486] cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
          role="dialog"
        >
          <div className="my-auto w-full max-w-3xl rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] text-[#F9F8F8] overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#7E7F9A]/30 bg-[#1F202E] px-6 py-4">
              <h2 className="font-display text-xl font-semibold">
                {form.id ? "Edit Blog Post" : "Write New Blog Post"}
              </h2>
              <button
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/30 bg-[#272838] text-[#B5B6CA] hover:text-[#F9F8F8] cursor-pointer"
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
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Headline / Title *
                </span>
                <input
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Category
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="Wedding, Birthdays, Corporate"
                    type="text"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Author
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    type="text"
                    value={form.author}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, author: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Status
                  </span>
                  <select
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                <span className="text-xs font-medium text-[#DFDFE8]">
                  Excerpt / Summary
                </span>
                <textarea
                  className="mt-1.5 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-3 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Article Body
                  </span>
                  <div className="inline-flex rounded-lg border border-[#7E7F9A]/30 bg-[#272838] p-0.5 text-[11px]">
                    <button
                      className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        editorMode === "write"
                          ? "bg-[#7E7F9A]/25 text-[#F9F8F8]"
                          : "text-[#B5B6CA]"
                      }`}
                      type="button"
                      onClick={() => setEditorMode("write")}
                    >
                      Write
                    </button>
                    <button
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                        editorMode === "preview"
                          ? "bg-[#7E7F9A]/25 text-[#F9F8F8]"
                          : "text-[#B5B6CA]"
                      }`}
                      type="button"
                      onClick={() => setEditorMode("preview")}
                    >
                      <Eye className="h-3 w-3" />
                      Preview
                    </button>
                  </div>
                </div>

                {editorMode === "write" ? (
                  <textarea
                    className="w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-3.5 text-sm leading-relaxed text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="Write your full article paragraphs here..."
                    rows={7}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                  />
                ) : (
                  <div className="min-h-[180px] rounded-xl border border-[#7E7F9A]/30 bg-[#272838] p-4 space-y-3 text-sm leading-relaxed text-[#DFDFE8]">
                    {form.content.trim() ? (
                      form.content
                        .split(/\n\s*\n/)
                        .map((para, idx) => <p key={idx}>{para}</p>)
                    ) : (
                      <p className="text-[#A3A4BA]">
                        Nothing to preview yet. Switch to Write to draft your
                        post.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* SEO Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-[#7E7F9A]/30 pt-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    SEO Meta Title
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                    placeholder="Auto-filled from headline if blank"
                    type="text"
                    value={form.seoTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, seoTitle: e.target.value }))
                    }
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    Publish Date
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#F9F8F8] [color-scheme:dark] focus:border-[#F3DE8A] focus:outline-none"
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
                  <span className="text-xs font-medium text-[#DFDFE8]">
                    SEO Meta Description
                  </span>
                  <input
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 text-xs text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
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
                <p className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-3.5 py-2 text-xs text-[#F5B7AD]">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-3 border-t border-[#7E7F9A]/30 pt-4">
                <button
                  className="h-10 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#DFDFE8] cursor-pointer"
                  type="button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <Button
                  className="h-10 rounded-xl bg-[#EB9486] px-5 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B]"
                  isDisabled={saving}
                  type="submit"
                >
                  {saving ? "Saving..." : form.id ? "Update Post" : "Save Post"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F9F8F8]">
              Delete Blog Post?
            </h2>
            <p className="text-sm text-[#B5B6CA]">
              Permanently remove{" "}
              <strong className="text-[#F9F8F8]">{deleteTarget.title}</strong>?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                className="h-9 rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-4 text-xs font-semibold text-[#DFDFE8] cursor-pointer"
                type="button"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                className="h-9 rounded-xl bg-[#EB9486] px-4 text-xs font-semibold text-[#272838] hover:bg-[#F2A79B] cursor-pointer"
                type="button"
                onClick={() => void handleDelete(deleteTarget)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
