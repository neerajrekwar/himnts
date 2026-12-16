import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = await readAdminDb();
  const post = db.blogs.find(
    (item) => item.slug === slug && item.status === "Published"
  );
  if (!post) {
    return { title: "Article Not Found | Himnts Journal" };
  }
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
  };
}

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readAdminDb();
  const post = db.blogs.find(
    (item) => item.slug === slug && item.status === "Published"
  );

  if (!post) {
    notFound();
  }

  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const otherPosts = db.blogs
    .filter((item) => item.status === "Published" && item.id !== post.id)
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        <div className="border-b border-[#111111] bg-white px-6 py-3 flex items-center justify-between font-mono text-xs uppercase tracking-wider">
          <Link
            className="inline-flex items-center gap-1.5 font-bold text-[#111111] hover:text-[#FF4D00]"
            href="/journal"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>ALL JOURNAL GUIDES</span>
          </Link>
          <span className="text-zinc-500">{post.category}</span>
        </div>

        <article className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 bg-white p-6 sm:p-10 lg:p-12 lg:border-r border-[#111111] space-y-6">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-600 uppercase">
              <span className="font-bold text-[#FF4D00]">{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>BY {post.author}</span>
              <span aria-hidden="true">·</span>
              <span>{post.publishedAt}</span>
              <span aria-hidden="true">·</span>
              <span>{post.readTime}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#111111] leading-[1.05]">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg font-medium text-zinc-700 leading-relaxed border-b border-[#D4D4D8] pb-6">
              {post.excerpt}
            </p>

            <div className="space-y-5 max-w-2xl">
              {paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className="text-base leading-[1.75] text-[#111111]"
                >
                  {para}
                </p>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 bg-[#F9F9F8] p-6 sm:p-8 flex flex-col justify-between gap-8 border-t lg:border-t-0 border-[#111111]">
            <div className="border border-[#111111] bg-white p-6 space-y-4">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
                BOOK THIS LOOK
              </p>
              <h2 className="text-xl font-bold uppercase tracking-tight text-[#111111]">
                90-MINUTE EXPRESS STYLING ACROSS DELHI NCR.
              </h2>
              <p className="text-sm text-zinc-700 leading-relaxed">
                Lock any slot with ₹499 advance and our uniformed Dwarka team
                handles setup, lighting, and next-day prop pickup.
              </p>
              <div className="space-y-2.5 pt-2">
                {post.coverImageUrl && post.coverImageUrl.startsWith("/") && (
                  <Link
                    className="flex items-center justify-between bg-[#FF4D00] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
                    href={post.coverImageUrl}
                  >
                    <span>VIEW REFERENCED SETUP</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  className="flex items-center justify-between border border-[#111111] bg-[#F9F9F8] px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                  href="/contact"
                >
                  <span>REQUEST CUSTOM QUOTE</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {otherPosts.length > 0 && (
              <div className="space-y-3">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                  MORE FIELD GUIDES
                </p>
                <div className="divide-y divide-[#111111] border border-[#111111] bg-white">
                  {otherPosts.map((other) => (
                    <Link
                      key={other.id}
                      className="block p-4 hover:bg-[#F9F9F8] transition-colors space-y-1"
                      href={`/journal/${other.slug}`}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase text-[#FF4D00]">
                        {other.category} · {other.readTime}
                      </span>
                      <p className="text-sm font-bold text-[#111111]">
                        {other.title}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </article>
      </main>
    </div>
  );
}
