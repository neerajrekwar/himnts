"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";

export default function LegacyAccountRedirectPage() {
  const router = useRouter();
  const { authLoading, isAuthenticated, user } = useRoleAuth();

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }
    router.replace(getUserPortalPath(user));
  }, [authLoading, isAuthenticated, user, router]);

  return (
    <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-600">
      REDIRECTING TO YOUR CUSTOMER PORTAL...
    </div>
  );
}
