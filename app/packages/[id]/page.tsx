import type { Metadata } from "next";

import { TRENDING_PACKAGES, formatINR } from "@/data/himnts-catalog";
import {
  getPackageDetailById,
  getSimilarPackages,
} from "@/data/himnts-package-details";
import { PackageDetailCustomizer } from "@/components/himnts/PackageDetailCustomizer";

interface PackagePageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return [
    ...TRENDING_PACKAGES.map((pkg) => ({ id: pkg.id })),
    { id: "rose-gold-sequin-arch-setup" },
  ];
}

export async function generateMetadata({
  params,
}: PackagePageProps): Promise<Metadata> {
  const { id } = await params;
  const pkg = getPackageDetailById(id);

  return {
    title: `${pkg.title} (${formatINR(pkg.price)}) — Customize & Book`,
    description: pkg.shortDescription,
  };
}

export default async function PackageDetailPage({ params }: PackagePageProps) {
  const { id } = await params;
  const pkg = getPackageDetailById(id);
  const similarPackages = getSimilarPackages(pkg.id);

  return (
    <PackageDetailCustomizer pkg={pkg} similarPackages={similarPackages} />
  );
}
