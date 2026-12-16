import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Decor Journal & Planning Guides | Himnts Decor",
  description:
    "Practical home Haldi styling guides, corporate launch checklists, pastel baby shower palettes, and birthday backdrop blueprints by Himnts Delhi NCR.",
};

export default async function JournalIndexPage() {
  const db = await readAdminDb();
  const published = db.blogs.filter((post) => post.status === "Published");

  const leadPost = published[0] ?? null;
  const secondaryPosts = published.slice(1);

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111]">
      <SwissSubHeader />

      <main>
        {/* Header Band */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-12 lg:border-r border-b lg:border-b-0 border-[#111111] space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              DECOR JOURNAL &amp; VENUE GUIDES
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              STYLING FIELD NOTES.
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Practical space checklists, zero-damage rigging tips, and lighting
              notes written by our lead Delhi NCR celebration stylists.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-1.5">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                PUBLISHED GUIDES
              </p>
              <p className="font-mono text-3xl font-black text-[#111111] tabular-nums">
                {String(published.length).padStart(2, "0")} ARTICLES
              </p>
            </div>

            <Link
              className="flex items-center justify-between rounded-none bg-[#FF4D00] px-5 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors"
              href="/catalog"
            >
              <span>EXPLORE LIVE PACKAGES</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {published.length === 0 ? (
          <section className="bg-white p-12 text-center border-b border-[#111111] space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              JOURNAL ARCHIVE UPDATING
            </p>
            <p className="text-sm text-zinc-600">
              New Delhi NCR event planning guides are being published shortly.
            </p>
          </section>
        ) : (
          <>
            {/* Featured Lead Article */}
            {leadPost && (
              <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111] bg-white">
                <div className="lg:col-span-7 p-6 sm:p-10 lg:border-r border-[#111111] flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-600 uppercase">
                      <span className="font-bold text-[#FF4D00]">
                        {leadPost.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{leadPost.author}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadPost.publishedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>{leadPost.readTime}</span>
                    </div>

                    <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#111111] leading-tight">
                      {leadPost.title}
                    </h2>

                    <p className="text-base leading-relaxed text-zinc-700 max-w-2xl">
                      {leadPost.excerpt}
                    </p>
                  </div>

                  <div>
                    <Link
                      className="inline-flex items-center gap-2 rounded-none bg-[#111111] px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FF4D00] transition-colors"
                      href={`/journal/${leadPost.slug}`}
                    >
                      <span>READ FULL GUIDE</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#F9F9F8] p-6 sm:p-10 flex flex-col justify-between gap-6 border-t lg:border-t-0 border-[#111111]">
                  <div className="space-y-2">
                    <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-500">
                      MATCHING SETUP BLUEPRINT
                    </p>
                    <p className="font-mono text-sm font-bold uppercase text-[#111111]">
                      READY TO BOOK THIS STYLE?
                    </p>
                    <p className="text-xs leading-relaxed text-zinc-600">
                      Every setup featured in our field notes can be booked at a
                      fixed upfront price with 90-minute NCR dispatch.
                    </p>
                  </div>

                  <Link
                    className="flex items-center justify-between border border-[#111111] bg-white px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                    href={leadPost.coverImageUrl || "/catalog"}
                  >
                    <span>INSPECT REFERENCED PACKAGE</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </section>
            )}

            {/* Remaining Published Articles */}
            {secondaryPosts.length > 0 && (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-[#111111] gap-[1px] border-b border-[#111111]">
                {secondaryPosts.map((post) => (
                  <article
                    key={post.id}
                    className="bg-white p-6 sm:p-8 flex flex-col justify-between gap-6"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500 uppercase">
                        <span className="font-bold text-[#FF4D00]">
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.publishedAt}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.readTime}</span>
                      </div>

                      <h2 className="text-xl font-bold tracking-tight text-[#111111] leading-snug">
                        {post.title}
                      </h2>

                      <p className="text-sm leading-relaxed text-zinc-700">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="border-t border-[#D4D4D8] pt-4 flex items-center justify-between gap-3">
                      <span className="font-mono text-[11px] uppercase text-zinc-500">
                        BY {post.author}
                      </span>
                      <Link
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:text-[#FF4D00]"
                        href={`/journal/${post.slug}`}
                      >
                        <span>READ</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
