import type { Metadata } from "next";

import { UserPortalShell } from "@/components/himnts/user/UserPortalShell";

export const metadata: Metadata = {
  title: "Customer Hub",
  robots: {
    index: false,
    follow: false,
  },
};

export default function UserPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <UserPortalShell>{children}</UserPortalShell>;
}
