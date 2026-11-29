import type { Metadata } from "next";

import { AdminAuthProvider } from "@/components/himnts/admin/AdminAuthContext";

export const metadata: Metadata = {
  title: {
    default: "Himnts Admin Console",
    template: "%s | Himnts Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRouteGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminAuthProvider>{children}</AdminAuthProvider>;
}
