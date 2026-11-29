import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Himnts Worker Dispatch Portal",
    template: "%s | Himnts Field Crew",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function WorkerRouteGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
