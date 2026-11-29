import type { Metadata } from "next";

import { CatalogDirectory } from "@/components/himnts/CatalogDirectory";
import { buildCatalogDirectoryData } from "@/lib/catalog-view";
import { readAdminDb } from "@/lib/admin-store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Decoration Catalog — All Types & Categories",
  description:
    "Explore all Himnts decoration types and category-based packages for Birthdays, Anniversaries, Baby Welcome, Haldi/Mehendi, Proposals, Corporate Openings, and Custom Neon.",
};

export default async function CatalogPage() {
  const db = await readAdminDb();
  const { categories, packages } = buildCatalogDirectoryData(
    db.categories,
    db.packages
  );

  return <CatalogDirectory categories={categories} packages={packages} />;
}
