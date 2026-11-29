"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@heroui/react";
import {
  ChevronDown,
  MapPin,
  Menu,
  MessageCircle,
  PackageSearch,
  X,
} from "lucide-react";

import { CITIES, type OccasionFilter } from "@/data/himnts-catalog";

interface HeaderProps {
  selectedCity: string;
  onSelectCity: (city: string) => void;
  onNavigateOccasion: (occasion: OccasionFilter) => void;
  onScrollToGallery: () => void;
  onOpenTrackOrder: () => void;
  onOpenBooking: () => void;
}

const NAV_ITEMS: {
  label: string;
  action: "occasion" | "gallery";
  occasion?: OccasionFilter;
}[] = [
  { label: "Birthdays", action: "occasion", occasion: "Birthday" },
  { label: "Anniversaries", action: "occasion", occasion: "Anniversary" },
  { label: "Baby Shower", action: "occasion", occasion: "Welcome Baby" },
  { label: "Custom Setups", action: "occasion", occasion: "Custom" },
  { label: "Real Gallery", action: "gallery" },
];

export function Header({
  selectedCity,
  onSelectCity,
  onNavigateOccasion,
  onScrollToGallery,
  onOpenTrackOrder,
  onOpenBooking,
}: HeaderProps) {
  const [cityOpen, setCityOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setCityOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleNavClick = (item: (typeof NAV_ITEMS)[number]) => {
    setMobileMenuOpen(false);
    if (item.action === "gallery") {
      onScrollToGallery();
    } else if (item.occasion) {
      onNavigateOccasion(item.occasion);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#7E7F9A]/25 bg-[#272838]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Geometric Himnts Brand Mark + Wordmark */}
        <a
          className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A] rounded-md"
          href="#top"
        >
          <span
            aria-hidden="true"
            className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#7E7F9A]/50 bg-gradient-to-br from-[#EB9486]/35 via-[#323347] to-[#272838] transition-transform duration-200 group-hover:scale-105"
          >
            <span className="h-3.5 w-3.5 rotate-45 rounded-[3px] border-2 border-[#F3DE8A]" />
            <span className="absolute h-1.5 w-1.5 rounded-full bg-[#EB9486]" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-[#F9F8F8]">
            Himnts
          </span>
        </a>

        {/* Center: Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              className="whitespace-nowrap shrink-0 text-sm font-medium text-[#DFDFE8] transition-colors duration-150 hover:text-[#F3DE8A] hover:underline underline-offset-8 decoration-[#F3DE8A] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A] rounded"
              type="button"
              onClick={() => handleNavClick(item)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right: Location Selector, Track Order, Primary CTA, WhatsApp Quick Chat */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* City / Location Selector */}
          <div ref={dropdownRef} className="relative">
            <button
              aria-expanded={cityOpen}
              aria-haspopup="listbox"
              className="flex h-9 items-center gap-1.5 rounded-full border border-[#7E7F9A]/40 bg-[#323347]/70 px-3 text-xs font-medium text-[#F9F8F8] transition-colors hover:border-[#F3DE8A]/60 hover:bg-[#323347] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A]"
              type="button"
              onClick={() => setCityOpen((open) => !open)}
            >
              <MapPin className="h-3.5 w-3.5 text-[#F3DE8A] shrink-0" />
              <span>{selectedCity}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#B5B6CA] transition-transform duration-150 ${
                  cityOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {cityOpen && (
              <div
                className="absolute right-0 mt-2 w-44 rounded-xl border border-[#7E7F9A]/40 bg-[#323347] p-1.5 shadow-2xl z-50"
                role="listbox"
              >
                {CITIES.map((city) => {
                  const isActive = city === selectedCity;
                  return (
                    <button
                      key={city}
                      aria-selected={isActive}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                        isActive
                          ? "bg-[#EB9486] text-[#272838]"
                          : "text-[#F9F8F8] hover:bg-[#272838]/50"
                      }`}
                      role="option"
                      type="button"
                      onClick={() => {
                        onSelectCity(city);
                        setCityOpen(false);
                      }}
                    >
                      <span>{city}</span>
                      {isActive && (
                        <span className="text-[11px] font-mono">Active</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Track Order */}
          <button
            className="hidden md:inline-flex h-9 items-center gap-1.5 px-2.5 text-sm font-medium text-[#DFDFE8] transition-colors hover:text-[#F3DE8A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A] rounded-md"
            type="button"
            onClick={onOpenTrackOrder}
          >
            <PackageSearch className="h-4 w-4 text-[#EB9486]" />
            <span>Track Order</span>
          </button>

          {/* Primary High-Contrast CTA (10% Accent: #F3DE8A bg + #272838 ink = 14.8:1 contrast) */}
          <Button
            className="hidden sm:inline-flex h-9 rounded-lg bg-[#F3DE8A] px-4 text-sm font-semibold text-[#272838] hover:bg-[#F7E8A8] whitespace-nowrap shrink-0 transition-colors"
            size="sm"
            onPress={onOpenBooking}
          >
            Book Decor
          </Button>

          {/* WhatsApp Quick-Chat Icon Button */}
          <a
            aria-label="Chat with Himnts on WhatsApp"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/70 text-[#F9F8F8] transition-colors hover:border-[#F3DE8A]/60 hover:bg-[#7E7F9A]/30 hover:text-[#F3DE8A] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DE8A]"
            href="https://wa.me/919810000000?text=Hi%20Himnts!%20I%20would%20like%20to%20book%20a%20celebration%20setup."
            rel="noopener noreferrer"
            target="_blank"
          >
            <MessageCircle className="h-4 w-4" />
          </a>

          {/* Mobile Menu Toggle */}
          <button
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="inline-flex xl:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#7E7F9A]/40 bg-[#323347]/70 text-[#F9F8F8] hover:bg-[#7E7F9A]/30 cursor-pointer"
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden border-t border-[#7E7F9A]/25 bg-[#272838] px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                className="flex h-11 items-center justify-between rounded-lg px-3 text-left text-sm font-medium text-[#DFDFE8] hover:bg-[#323347]/60 hover:text-[#F3DE8A] cursor-pointer"
                type="button"
                onClick={() => handleNavClick(item)}
              >
                <span>{item.label}</span>
              </button>
            ))}
            <div className="mt-3 flex items-center gap-2 border-t border-[#7E7F9A]/25 pt-3">
              <button
                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#7E7F9A]/40 bg-[#323347] text-sm font-medium text-[#F9F8F8]"
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTrackOrder();
                }}
              >
                <PackageSearch className="h-4 w-4 text-[#F3DE8A]" />
                Track Order
              </button>
              <Button
                className="h-10 flex-1 rounded-lg bg-[#F3DE8A] text-sm font-semibold text-[#272838]"
                onPress={() => {
                  setMobileMenuOpen(false);
                  onOpenBooking();
                }}
              >
                Book Decor
              </Button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
