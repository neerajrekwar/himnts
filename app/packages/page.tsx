import type { Metadata } from "next";

import { CatalogDirectory } from "@/components/himnts/CatalogDirectory";
import { readAdminDb } from "@/lib/admin-store";
import { buildCatalogDirectoryData } from "@/lib/catalog-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Decoration Packages — Categories & Upfront Pricing",
  description:
    "Browse all Himnts celebration decoration packages across Birthdays, Anniversaries, Baby Welcome, Haldi, Mehendi, Corporate Openings, and Custom Neon setups.",
};

export default async function PackagesPage() {
  const db = await readAdminDb();
  const { categories, packages } = buildCatalogDirectoryData(
    db.categories,
    db.packages
  );

  return <CatalogDirectory categories={categories} packages={packages} />;
}
