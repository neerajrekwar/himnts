"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck2,
  LayoutDashboard,
  LogOut,
  MessageSquarePlus,
  Settings,
  Tag,
} from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";
import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import {
  deriveAccountUsername,
  getUserPortalPath,
} from "@/lib/user-portal";

export function UserPortalShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ username?: string }>();
  const { authLoading, isAuthenticated, user, logout } = useRoleAuth();

  const routeUsername = decodeURIComponent(params?.username || "");
  const expectedUsername = user
    ? deriveAccountUsername(user.name, user.email, user.username)
    : "";

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      const target = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${target}`);
      return;
    }
    if (user.role === "worker") {
      router.replace("/wks");
      return;
    }
    if (
      user.role === "user" &&
      routeUsername &&
      routeUsername.toLowerCase() !== expectedUsername.toLowerCase()
    ) {
      const prefix = `/u/${encodeURIComponent(routeUsername)}`;
      const subpath = pathname?.startsWith(prefix)
        ? pathname.slice(prefix.length)
        : "";
      router.replace(getUserPortalPath(user, subpath));
    }
  }, [
    authLoading,
    isAuthenticated,
    user,
    routeUsername,
    expectedUsername,
    pathname,
    router,
  ]);

  if (authLoading || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-600">
        {authLoading
          ? "VERIFYING CUSTOMER SESSION..."
          : "REDIRECTING TO /LOGIN..."}
      </div>
    );
  }

  const basePath = getUserPortalPath(user);
  const navTabs = [
    {
      code: "01",
      label: "OVERVIEW",
      href: basePath,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      code: "02",
      label: "BOOKINGS",
      href: `${basePath}/bookings`,
      icon: CalendarCheck2,
      exact: false,
    },
    {
      code: "03",
      label: "REVIEWS",
      href: `${basePath}/reviews`,
      icon: MessageSquarePlus,
      exact: false,
    },
    {
      code: "04",
      label: "COUPONS",
      href: `${basePath}/coupons`,
      icon: Tag,
      exact: false,
    },
    {
      code: "05",
      label: "SETTINGS",
      href: `${basePath}/settings`,
      icon: Settings,
      exact: false,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      {/* Authenticated Identity Banner */}
      <section className="border-b border-[#111111] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#111111]">
          <div className="lg:col-span-9 p-6 sm:p-8 space-y-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
              <span className="text-[#FF4D00]">
                [SYS.USER // CUSTOMER HUB]
              </span>
              <span className="border border-[#111111] bg-[#F9F9F8] px-2 py-0.5 text-[#111111]">
                @{expectedUsername}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tighter text-[#111111]">
              {user.name}
            </h1>
            <p className="font-mono text-xs uppercase tracking-wider text-zinc-600">
              {user.email} {user.phone ? `· ${user.phone}` : ""} · ROLE:{" "}
              {user.role.toUpperCase()}
            </p>
          </div>

          <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 divide-x lg:divide-x-0 lg:divide-y divide-[#111111]">
            <Link
              className="flex items-center justify-center gap-2 p-4 bg-[#F9F9F8] hover:bg-white font-mono text-xs font-bold uppercase tracking-wider text-[#111111] transition-colors"
              href="/catalog"
            >
              <span>BROWSE /CATALOG →</span>
            </Link>
            <button
              className="flex items-center justify-center gap-2 p-4 bg-[#111111] text-white hover:bg-[#FF4D00] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              type="button"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              <span>SIGN OUT</span>
            </button>
          </div>
        </div>

        {/* User Portal Sub-Navigation Bar */}
        <nav
          aria-label="User portal navigation"
          className="border-t border-[#111111] bg-[#F9F9F8] flex items-stretch overflow-x-auto divide-x divide-[#111111]"
        >
          {navTabs.map((tab) => {
            const active = tab.exact
              ? pathname === tab.href
              : Boolean(pathname?.startsWith(tab.href));
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                className={`flex items-center gap-2 px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                  active
                    ? "bg-[#111111] text-white"
                    : "bg-[#F9F9F8] text-[#111111] hover:bg-white hover:text-[#FF4D00]"
                }`}
                href={tab.href}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? "text-[#FF4D00]" : "text-zinc-500"
                  }`}
                />
                <span className={active ? "text-[#FF4D00]" : "text-zinc-400"}>
                  {tab.code}.
                </span>
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      </section>

      <main className="flex-1">{children}</main>
    </div>
  );
}
