import Link from "next/link";
import { ArrowLeft, HardHat } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { WorkerServiceProfileClient } from "@/components/himnts/worker/WorkerServiceProfileClient";
import {
  readAdminDb,
  resolveWorkerProfileBySlug,
} from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export default async function DynamicWorkerDecorationServicePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readAdminDb();
  const worker = resolveWorkerProfileBySlug(db, slug);

  if (!worker) {
    return (
      <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
        <SwissSubHeader />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-lg border-2 border-[#111111] bg-white p-8 space-y-5">
            <div className="inline-flex items-center gap-2 bg-[#111111] text-white px-3 py-1 font-mono text-xs font-bold uppercase">
              <HardHat className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span>404 {"//"} WORKER PROFILE NOT FOUND</span>
            </div>
            <h1 className="text-3xl font-black uppercase tracking-tight">
              DECORATION PROFESSIONAL NOT FOUND
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed">
              No active Himnts decoration professional matched{" "}
              <code className="font-mono font-bold text-[#111111]">
                /workers/{slug}
              </code>
              . Browse all verified field crews below.
            </p>
            <Link
              className="inline-flex items-center gap-2 bg-[#FF4D00] text-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors"
              href="/workers"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>VIEW ALL DECORATION PROFESSIONALS</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return <WorkerServiceProfileClient worker={worker} />;
}
