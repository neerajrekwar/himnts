import "./globals.css";
import { Metadata, Viewport } from "next";
import clsx from "clsx";

import { Providers } from "./providers";

import { fontDisplay, fontMono, fontSans } from "@/config/fonts";
import { SiteFooter } from "@/components/himnts/SiteFooter";

export const metadata: Metadata = {
  title: {
    default: "Himnts — Same-Day Event & Balloon Decoration in Delhi NCR",
    template: "%s | Himnts",
  },
  description:
    "Curated balloon arches, romantic candlelight setups, and custom theme backdrops delivered and styled at your doorstep in 90 minutes.",
  openGraph: {
    title: "Himnts — Same-Day Event & Balloon Decoration in Delhi NCR",
    description:
      "Curated balloon arches, romantic candlelight setups, and custom theme backdrops delivered and styled at your doorstep in 90 minutes.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: "#272838",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html className="dark" suppressHydrationWarning lang="en">
      <head />
      <body
        className={clsx(
          "min-h-screen bg-[#272838] text-[#F9F8F8] font-sans antialiased selection:bg-[#EB9486]/35 selection:text-[#F9F8F8]",
          fontSans.variable,
          fontDisplay.variable,
          fontMono.variable
        )}
      >
        <Providers
          themeProps={{
            attribute: "class",
            defaultTheme: "dark",
            forcedTheme: "dark",
          }}
        >
          <div className="flex min-h-screen flex-col">
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  );
}
