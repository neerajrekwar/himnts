"use client";

import { useEffect, useState } from "react";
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
        <div className="h-10 w-64 animate-pulse bg-zinc-200" />
        <div className="h-80 animate-pulse border border-[#111111] bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-[#111111] pb-5">
        <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
          [ADM.09 // GLOBAL STOREFRONT CONFIGURATION]
        </p>
        <h1 className="mt-1 text-2xl sm:text-4xl font-black uppercase tracking-tight text-[#111111]">
          SITE SETTINGS &amp; POLICY CONTROLS
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Configure concierge contact numbers, studio address, promotional
          announcement bar, and booking SLA windows.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 border border-[#111111] bg-white px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111]">
          <Check className="h-4 w-4 text-[#FF4D00]" />
          <span>SITE SETTINGS SAVED SUCCESSFULLY.</span>
        </div>
      )}

      {error && (
        <div className="border border-[#FF4D00] bg-[#FF4D00]/10 px-4 py-3 font-mono text-xs font-bold uppercase text-[#FF4D00]">
          {error}
        </div>
      )}

      <form className="space-y-6" onSubmit={handleSubmit}>
        {/* Contact & Studio Identity */}
        <section className="border border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
            01 // CONCIERGE CONTACT &amp; STUDIO IDENTITY
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                BRAND NAME
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                type="text"
                value={settings.brandName}
                onChange={(e) =>
                  setSettings({ ...settings, brandName: e.target.value })
                }
              />
            </label>
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                CONCIERGE EMAIL
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                type="email"
                value={settings.conciergeEmail}
                onChange={(e) =>
                  setSettings({ ...settings, conciergeEmail: e.target.value })
                }
              />
            </label>
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                WHATSAPP BOOKING DESK
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                type="text"
                value={settings.whatsappNumber}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappNumber: e.target.value })
                }
              />
            </label>
            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                SUPPORT PHONE LINE
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                type="text"
                value={settings.supportPhone}
                onChange={(e) =>
                  setSettings({ ...settings, supportPhone: e.target.value })
                }
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                STUDIO DISPATCH HUB ADDRESS
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                type="text"
                value={settings.studioAddress}
                onChange={(e) =>
                  setSettings({ ...settings, studioAddress: e.target.value })
                }
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                OPERATING HOURS
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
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
        <section className="border border-[#111111] bg-white">
          <div className="border-b border-[#111111] bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
            02 // PROMOTIONAL BANNER &amp; BOOKING POLICIES
          </div>

          <div className="p-6 space-y-4">
            <label className="inline-flex items-center gap-2 font-mono text-xs uppercase text-[#111111] cursor-pointer">
              <input
                checked={settings.announcementEnabled}
                className="h-4 w-4 accent-[#FF4D00]"
                type="checkbox"
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    announcementEnabled: e.target.checked,
                  })
                }
              />
              <span>ENABLE STOREFRONT PROMOTIONAL ANNOUNCEMENT BANNER</span>
            </label>

            <label className="block">
              <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                ANNOUNCEMENT TEXT
              </span>
              <input
                className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                type="text"
                value={settings.announcementText}
                onChange={(e) =>
                  setSettings({ ...settings, announcementText: e.target.value })
                }
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <label className="block">
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  SAME-DAY CUTOFF (HRS)
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  FREE RESCHEDULE (HRS)
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
                <span className="font-mono text-[11px] font-bold uppercase text-[#111111]">
                  FULL REFUND WINDOW (HRS)
                </span>
                <input
                  className="mt-1 h-10 w-full border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none tabular-nums"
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
          </div>
        </section>

        <div className="flex justify-end">
          <button
            className="h-12 bg-[#FF4D00] px-7 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#FF4D00]"
            disabled={saving}
            type="submit"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "SAVING SETTINGS..." : "SAVE SITE SETTINGS"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
