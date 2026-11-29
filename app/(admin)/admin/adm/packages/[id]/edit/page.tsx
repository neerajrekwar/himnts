import type { Metadata } from "next";

import { PackageEditorForm } from "@/components/himnts/admin/PackageEditorForm";

export const metadata: Metadata = {
  title: "Edit Package — Admin Studio | Himnts",
};

interface EditPackagePageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditPackagePage({
  params,
}: EditPackagePageProps) {
  const { id } = await params;
  return <PackageEditorForm mode="edit" packageId={decodeURIComponent(id)} />;
}
