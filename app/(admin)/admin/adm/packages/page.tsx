import type { Metadata } from "next";

import { PackagesManager } from "@/components/himnts/admin/PackagesManager";

export const metadata: Metadata = {
  title: "Packages",
};

export default function AdminPackagesPage() {
  return <PackagesManager />;
}
