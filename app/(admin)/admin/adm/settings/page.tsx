import type { Metadata } from "next";

import { SettingsManager } from "@/components/himnts/admin/SettingsManager";

export const metadata: Metadata = {
  title: "Site Settings",
};

export default function AdminSettingsPage() {
  return <SettingsManager />;
}
