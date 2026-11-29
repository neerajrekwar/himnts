import type { Metadata } from "next";

import {
  getPackageDetailById,
  getSimilarPackages,
} from "@/data/himnts-package-details";
import { PackageDetailCustomizer } from "@/components/himnts/PackageDetailCustomizer";

export const metadata: Metadata = {
  title: "Rose Gold Sequin Arch Setup (₹2,499) — Customize & Book",
  description:
    "Customize and book Himnts' signature Rose Gold Sequin Arch Setup with 150 metallic chrome balloons, rented Happy Birthday neon sign, and same-day 60–75 minute setup.",
};

export default function FeaturedPackagePage() {
  const pkg = getPackageDetailById("rose-gold-sequin-arch");
  const similarPackages = getSimilarPackages(pkg.id);

  return (
    <PackageDetailCustomizer pkg={pkg} similarPackages={similarPackages} />
  );
}
