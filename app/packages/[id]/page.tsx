import { redirect } from "next/navigation";

interface LegacyPackageRedirectProps {
  params: Promise<{ id: string }>;
}

export default async function LegacyPackageDetailRedirect({
  params,
}: LegacyPackageRedirectProps) {
  const { id } = await params;
  redirect(`/package/${encodeURIComponent(decodeURIComponent(id))}`);
}
