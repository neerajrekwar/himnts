import type { Metadata } from "next";

import { AdminLoginView } from "@/components/himnts/admin/AdminLoginView";

export const metadata: Metadata = {
  title: "Admin Sign In",
};

export default function AdminLoginPage() {
  return <AdminLoginView />;
}
