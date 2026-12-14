import Link from "next/link";
import { ArrowRight, HardHat, MapPin, ShieldCheck } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { listWorkerProfiles, readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export default async function WorkersDirectoryPage() {
  const db = await readAdminDb();
  const workers = listWorkerProfiles(db);

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      {/* Header Band */}
      <section className="border-b border-[#111111] bg-[#F9F9F8] p-6 sm:p-10">
        <div className="max-w-4xl space-y-4">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
            [SYS.CREW {"//"} VERIFIED DECORATION PROFESSIONALS]
          </p>
          <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
            BOOK DIRECTLY BY
            <br />
            DECORATOR CREW.
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-zinc-700 leading-relaxed">
            Each Himnts field professional maintains their own dedicated
            decoration service page with transparent fixed pricing, coverage
            zones, and direct QR-verified on-site dispatch.
          </p>
        </div>
      </section>

      {/* 3-Column Swiss Grid of Worker Professionals */}
      <main className="flex-1">
        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#111111] bg-[#111111] gap-[1px]">
          {workers.map((w, index) => {
            const minPrice =
              w.services.length > 0
                ? Math.min(...w.services.map((s) => s.price))
                : 2499;
            return (
              <article
                key={w.slug}
                className="bg-white flex flex-col justify-between group"
              >
                <div>
                  <div className="border-b border-[#111111] px-5 py-2.5 flex items-center justify-between font-mono text-xs font-bold uppercase bg-[#F9F9F8]">
                    <span className="inline-flex items-center gap-1.5">
                      <HardHat className="h-3.5 w-3.5 text-[#FF4D00]" />
                      <span>CREW 0{index + 1}</span>
                    </span>
                    <span className="text-zinc-600">
                      {w.services.length} SERVICES
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <p className="font-mono text-[11px] font-bold uppercase text-[#FF4D00]">
                        {w.crewName}
                      </p>
                      <h2 className="text-2xl font-black uppercase tracking-tight text-[#111111] mt-1">
                        {w.name}
                      </h2>
                    </div>

                    <p className="font-mono text-xs uppercase text-zinc-600">
                      {w.specialty}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {w.zones.slice(0, 4).map((zone) => (
                        <span
                          key={zone}
                          className="inline-flex items-center gap-1 border border-[#111111] bg-[#F9F9F8] px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                        >
                          <MapPin className="h-2.5 w-2.5 text-[#FF4D00]" />
                          {zone}
                        </span>
                      ))}
                    </div>

                    <div className="border-t border-[#D4D4D8] pt-3 flex items-center justify-between font-mono text-[11px] uppercase text-zinc-600">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#FF4D00]" />
                        WALL-SAFE CERTIFIED
                      </span>
                      <span className="font-bold text-[#111111] tabular-nums">
                        FROM ₹{minPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>

                <Link
                  className="border-t border-[#111111] flex items-center justify-between px-6 py-4 bg-[#F9F9F8] font-mono text-xs font-bold uppercase tracking-wider text-[#111111] group-hover:bg-[#FF4D00] group-hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
                  href={`/workers/${w.slug}`}
                >
                  <span>OPEN WORKER SERVICE PAGE</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
