import type { Metadata } from "next";

import { PackageEditorForm } from "@/components/himnts/admin/PackageEditorForm";

export const metadata: Metadata = {
  title: "Create Package — Admin Studio | Himnts",
};

export default function AdminNewPackagePage() {
  return <PackageEditorForm mode="create" />;
}
