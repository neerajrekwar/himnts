import type { Metadata } from "next";

import { PackageDetailCustomizer } from "@/components/himnts/PackageDetailCustomizer";
import { formatINR } from "@/data/himnts-catalog";
import { readAdminDb } from "@/lib/admin-store";
import {
  getSimilarPackagesFromDb,
  resolvePackageDetailFromDb,
} from "@/lib/catalog-view";

export const dynamic = "force-dynamic";

interface PackagePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: PackagePageProps): Promise<Metadata> {
  const { id } = await params;
  const db = await readAdminDb();
  const pkg = resolvePackageDetailFromDb(
    db.categories,
    db.packages,
    decodeURIComponent(id)
  );

  return {
    title: `${pkg.title} (${formatINR(pkg.price)}) — Customize & Book`,
    description: pkg.shortDescription,
  };
}

export default async function SinglePackagePage({ params }: PackagePageProps) {
  const { id } = await params;
  const db = await readAdminDb();
  const pkg = resolvePackageDetailFromDb(
    db.categories,
    db.packages,
    decodeURIComponent(id)
  );
  const similarPackages = getSimilarPackagesFromDb(
    db.categories,
    db.packages,
    pkg.id
  );

  return (
    <PackageDetailCustomizer pkg={pkg} similarPackages={similarPackages} />
  );
}
