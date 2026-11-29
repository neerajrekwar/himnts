import type { Metadata } from "next";

import { ServiceAreasManager } from "@/components/himnts/admin/ServiceAreasManager";

export const metadata: Metadata = {
  title: "Service Areas",
};

export default function AdminServiceAreasPage() {
  return <ServiceAreasManager />;
}
