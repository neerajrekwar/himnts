import { Suspense } from "react";
import type { Metadata } from "next";

import { PackagesManager } from "@/components/himnts/admin/PackagesManager";

export const metadata: Metadata = {
  title: "Packages",
};

export default function AdminPackagesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 border border-[#111111] bg-white animate-pulse" />
      }
    >
      <PackagesManager />
    </Suspense>
  );
}
