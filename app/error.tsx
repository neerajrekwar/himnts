"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, RotateCcw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex items-center justify-center p-6">
      <main className="w-full max-w-xl border border-[#111111] bg-white">
        <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-[#FF4D00]" />
            SYSTEM EXCEPTION // RECOVERY
          </span>
          <span className="text-[#FF4D00]">ERR.500</span>
        </div>

        <div className="p-6 sm:p-8 space-y-4">
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#111111]">
            UNEXPECTED RENDER FAULT
          </h1>
          <p className="text-sm text-zinc-700 leading-relaxed">
            This view encountered a temporary interruption. Retry the segment
            below or return to the Himnts dispatch catalog.
          </p>
          {error?.message && (
            <p className="border border-[#111111] bg-[#F9F9F8] px-3 py-2 font-mono text-xs text-zinc-700 break-words">
              {error.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-[#111111] divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
          <button
            className="flex items-center justify-center gap-2 bg-[#FF4D00] px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            type="button"
            onClick={() => reset()}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>RETRY SEGMENT</span>
          </button>
          <Link
            className="flex items-center justify-center gap-2 bg-white px-6 py-4 font-mono text-xs font-bold uppercase tracking-wider text-[#111111] hover:bg-[#111111] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            href="/"
          >
            <span>RETURN HOME</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
