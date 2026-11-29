"use client";

import { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { Check, Save } from "lucide-react";

import type { AdminSiteSettings } from "@/lib/admin-types";
import { useAdminAuth } from "@/components/himnts/admin/AdminAuthContext";

export function SettingsManager() {
  const { adminFetch } = useAdminAuth();
  const [settings, setSettings] = useState<AdminSiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setSettings(data.settings);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedNotice(false);
    setError("");
    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update site settings.");
        return;
      }
      setSettings(data.settings);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-[#323347]" />
        <div className="h-80 animate-pulse rounded-2xl border border-[#7E7F9A]/30 bg-[#323347]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-xs font-medium text-[#F3DE8A]">
          Global Storefront Configuration
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F9F8F8]">
          Site Settings &amp; Policy Controls
        </h1>
        <p className="mt-1 text-sm text-[#B5B6CA]">
          Configure concierge contact numbers, studio address, promotional
          announcement bar, and booking SLA windows.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <Check className="h-4 w-4" />
          <span>Site settings saved successfully.</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#EB9486]/40 bg-[#EB9486]/10 px-4 py-2.5 text-xs text-[#F5B7AD]">
          {error}
        </div>
      )}

      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Contact & Studio Identity */}
        <section className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F9F8F8]">
            Concierge Contact &amp; Studio Identity
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Brand Name
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                type="text"
                value={settings.brandName}
                onChange={(e) =>
                  setSettings({ ...settings, brandName: e.target.value })
                }
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Concierge Email
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                type="email"
                value={settings.conciergeEmail}
                onChange={(e) =>
                  setSettings({ ...settings, conciergeEmail: e.target.value })
                }
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                WhatsApp Booking Desk
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappNumber: e.target.value })
                }
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Support Phone Line
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                type="text"
                value={settings.supportPhone}
                onChange={(e) =>
                  setSettings({ ...settings, supportPhone: e.target.value })
                }
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Studio Dispatch Hub Address
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                type="text"
                value={settings.studioAddress}
                onChange={(e) =>
                  setSettings({ ...settings, studioAddress: e.target.value })
                }
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Operating Hours
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
                type="text"
                value={settings.operatingHours}
                onChange={(e) =>
                  setSettings({ ...settings, operatingHours: e.target.value })
                }
              />
            </label>
          </div>
        </section>

        {/* Announcement Banner & Booking SLAs */}
        <section className="rounded-2xl border border-[#7E7F9A]/30 bg-[#323347] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#F9F8F8]">
            Promotional Banner &amp; Booking Policies
          </h2>

          <label className="inline-flex items-center gap-2 text-xs text-[#DFDFE8] cursor-pointer">
            <input
              checked={settings.announcementEnabled}
              className="h-4 w-4 accent-[#F3DE8A]"
              type="checkbox"
              onChange={(e) =>
                setSettings({
                  ...settings,
                  announcementEnabled: e.target.checked,
                })
              }
            />
            <span>Enable storefront promotional announcement banner</span>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#DFDFE8]">
              Announcement Text
            </span>
            <input
              className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3.5 text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none"
              type="text"
              value={settings.announcementText}
              onChange={(e) =>
                setSettings({ ...settings, announcementText: e.target.value })
              }
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Same-Day Cutoff (hrs before slot)
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                max={24}
                min={1}
                type="number"
                value={settings.sameDayCutoffHours}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    sameDayCutoffHours: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Free Reschedule Window (hrs)
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                max={72}
                min={1}
                type="number"
                value={settings.freeRescheduleHours}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    freeRescheduleHours: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#DFDFE8]">
                Full Refund Window (hrs)
              </span>
              <input
                className="mt-1.5 h-10 w-full rounded-xl border border-[#7E7F9A]/30 bg-[#272838] px-3 font-mono text-sm text-[#F9F8F8] focus:border-[#F3DE8A] focus:outline-none tabular-nums"
                max={168}
                min={1}
                type="number"
                value={settings.fullRefundHours}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    fullRefundHours: Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <Button
            className="h-11 rounded-xl bg-[#EB9486] px-6 text-sm font-semibold text-[#272838] hover:bg-[#F2A79B] inline-flex items-center gap-2"
            isDisabled={saving}
            type="submit"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving Settings..." : "Save Site Settings"}</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
