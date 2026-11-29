"use client";

import { useState } from "react";
import {
  Button,
  Kbd,
  Link,
  SearchField,
  buttonVariants,
} from "@heroui/react";
import NextLink from "next/link";
import clsx from "clsx";

import { siteConfig } from "@/config/site";
import { ThemeSwitch } from "@/components/theme-switch";
import {
  TwitterIcon,
  DiscordIcon,
  HeartFilledIcon,
  SearchIcon,
  Logo,
} from "@/components/icons";
import { IconBrandInstagramFilled, IconMenu2, IconX } from "@tabler/icons-react";

export const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const searchInput = (
    <SearchField aria-label="Search" className="w-full lg:w-64">
      <SearchField.Group className="flex items-center gap-2">
        <SearchIcon className="text-base text-muted pointer-events-none shrink-0" />
        <SearchField.Input className="text-sm" placeholder="Search..." />
        <Kbd className="hidden lg:inline-flex shrink-0">
          <Kbd.Abbr keyValue="command" />
          <Kbd.Content>K</Kbd.Content>
        </Kbd>
      </SearchField.Group>
    </SearchField>
  );

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-6">
          <NextLink className="flex items-center gap-1" href="/">
            <Logo />
            <p className="font-bold text-inherit">ACME</p>
          </NextLink>
          <ul className="hidden lg:flex gap-4 items-center">
            {siteConfig.navItems.map((item) => (
              <li key={item.href}>
                <NextLink
                  className="text-sm text-foreground/80 transition-colors hover:text-foreground"
                  href={item.href}
                >
                  {item.label}
                </NextLink>
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden sm:flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Link
              aria-label="Twitter"
              href={siteConfig.links.twitter}
              rel="noopener noreferrer"
              target="_blank"
            >
              <TwitterIcon className="text-muted" />
            </Link>
            <Link
              aria-label="Discord"
              href={siteConfig.links.discord}
              rel="noopener noreferrer"
              target="_blank"
            >
              <DiscordIcon className="text-muted" />
            </Link>
            <Link
              aria-label="Instagram"
              href={siteConfig.links.instagram}
              rel="noopener noreferrer"
              target="_blank"
            >
              <IconBrandInstagramFilled className="text-muted" />
            </Link>
            <ThemeSwitch />
          </div>
          <div className="hidden lg:flex">{searchInput}</div>
          <div className="hidden md:flex">
            <Link
              className={clsx(
                buttonVariants({ variant: "secondary", size: "sm" }),
                "text-sm font-normal no-underline"
              )}
              href={siteConfig.links.sponsor}
              rel="noopener noreferrer"
              target="_blank"
            >
              <HeartFilledIcon className="text-danger" />
              Sponsor
            </Link>
          </div>
        </div>

        <div className="flex sm:hidden items-center gap-2">
          <Link
            aria-label="Instagram"
            href={siteConfig.links.instagram}
            rel="noopener noreferrer"
            target="_blank"
          >
            <IconBrandInstagramFilled className="text-muted" />
          </Link>
          <ThemeSwitch />
          <Button
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            isIconOnly
            size="sm"
            variant="ghost"
            onPress={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? <IconX size={20} /> : <IconMenu2 size={20} />}
          </Button>
        </div>
      </nav>

      {isMenuOpen && (
        <div className="sm:hidden border-t border-border bg-background px-6 py-4">
          {searchInput}
          <div className="mt-4 flex flex-col gap-2">
            {siteConfig.navMenuItems.map((item, index) => (
              <Link
                key={`${item.label}-${index}`}
                className={clsx(
                  "text-base no-underline",
                  index === 2
                    ? "text-accent"
                    : index === siteConfig.navMenuItems.length - 1
                      ? "text-danger"
                      : "text-foreground"
                )}
                href={item.href}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
