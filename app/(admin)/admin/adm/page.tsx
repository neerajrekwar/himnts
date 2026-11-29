import type { Metadata } from "next";

import { AdminOverviewView } from "@/components/himnts/admin/AdminOverviewView";

export const metadata: Metadata = {
  title: "Overview",
};

export default function AdminOverviewPage() {
  return <AdminOverviewView />;
}
