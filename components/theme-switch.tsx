"use client";

import { FC } from "react";
import { Button } from "@heroui/react";
import { useTheme } from "next-themes";
import clsx from "clsx";

import { SunFilledIcon, MoonFilledIcon } from "@/components/icons";

export interface ThemeSwitchProps {
  className?: string;
}

export const ThemeSwitch: FC<ThemeSwitchProps> = ({ className }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  const toggleTheme = () => {
    setTheme(isLight ? "dark" : "light");
  };

  return (
    <Button
      aria-label={`Switch to ${isLight ? "dark" : "light"} mode`}
      className={clsx("text-muted", className)}
      isIconOnly
      size="sm"
      variant="ghost"
      onPress={toggleTheme}
    >
      <SunFilledIcon className="hidden dark:block" size={22} />
      <MoonFilledIcon className="block dark:hidden" size={22} />
    </Button>
  );
};
