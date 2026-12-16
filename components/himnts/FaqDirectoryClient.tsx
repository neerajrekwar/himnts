"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

export interface FaqEntry {
  id: string;
  category:
    | "BOOKING & PAYMENT"
    | "SAME-DAY DISPATCH"
    | "WALL SAFETY & PROPS"
    | "CANCELLATION";
  question: string;
  answer: string;
}

const CATEGORIES = [
  "ALL",
  "BOOKING & PAYMENT",
  "SAME-DAY DISPATCH",
  "WALL SAFETY & PROPS",
  "CANCELLATION",
] as const;

export function FaqDirectoryClient({ items }: { items: FaqEntry[] }) {
  const [activeCategory, setActiveCategory] =
    useState<(typeof CATEGORIES)[number]>("ALL");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string>(items[0]?.id ?? "");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCategory !== "ALL" && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, activeCategory, query]);

  return (
    <div>
      {/* Filter & Search Toolbar */}
      <div className="border-b border-[#111111] bg-white p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                className={`px-3.5 py-2 font-mono text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#D4D4D8] bg-[#F9F9F8] text-[#111111] hover:border-[#111111]"
                }`}
                type="button"
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            aria-label="Search FAQs"
            className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-4 font-mono text-xs text-[#111111] placeholder:text-zinc-500 focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            placeholder="Search wall safety, refund, neon..."
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Accordion List */}
      {filtered.length === 0 ? (
        <div className="bg-white p-10 text-center space-y-2 border-b border-[#111111]">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            NO MATCHING QUESTIONS
          </p>
          <p className="text-sm text-zinc-600">
            Try clearing your search filter or contact our styling desk directly.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#111111] border-b border-[#111111] bg-white">
          {filtered.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  aria-expanded={isOpen}
                  className="w-full px-6 sm:px-10 py-5 flex items-start justify-between gap-4 text-left hover:bg-[#F9F9F8] transition-colors cursor-pointer"
                  type="button"
                  onClick={() => setOpenId(isOpen ? "" : item.id)}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                      <span className="font-bold text-[#FF4D00]">
                        Q{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#111111]">
                      {item.question}
                    </h2>
                  </div>

                  <ChevronDown
                    className={`h-5 w-5 text-[#111111] shrink-0 mt-1 transition-transform duration-150 ${
                      isOpen ? "rotate-180 text-[#FF4D00]" : ""
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="px-6 sm:px-10 pb-6 pt-1 max-w-3xl">
                    <p className="text-sm sm:text-base leading-relaxed text-zinc-700">
                      {item.answer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
