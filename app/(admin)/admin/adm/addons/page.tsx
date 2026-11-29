import type { Metadata } from "next";

import { AddonsManager } from "@/components/himnts/admin/AddonsManager";

export const metadata: Metadata = {
  title: "Add-Ons & Props",
};

export default function AdminAddonsPage() {
  return <AddonsManager />;
}
