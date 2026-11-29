"use client";

import type { ThemeProviderProps } from "next-themes";

import * as React from "react";
import { RouterProvider } from "@heroui/react";
import { useRouter } from "next/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";

import { RoleAuthProvider } from "@/components/himnts/auth/RoleAuthContext";

export interface ProvidersProps {
  children: React.ReactNode;
  themeProps?: ThemeProviderProps;
}

declare module "@react-types/shared" {
  interface RouterConfig {
    routerOptions: NonNullable<
      Parameters<ReturnType<typeof useRouter>["push"]>[1]
    >;
  }
}

export function Providers({ children, themeProps }: ProvidersProps) {
  const router = useRouter();

  return (
    <RouterProvider navigate={router.push}>
      <NextThemesProvider {...themeProps}>
        <RoleAuthProvider>{children}</RoleAuthProvider>
      </NextThemesProvider>
    </RouterProvider>
  );
}
