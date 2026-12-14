"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  CheckSquare,
  Save,
  Square,
  Truck,
  UserSquare2,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerPortalShell } from "@/components/himnts/worker/WorkerPortalShell";
import type { WorkerKitItem, WorkerProfileRecord } from "@/lib/admin-types";

export default function WorkerProfilePage() {
  const { authLoading, isAuthenticated, user, authFetch, updateSessionUser } =
    useRoleAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [workerSlug, setWorkerSlug] = useState("");
  const [availableZones, setAvailableZones] = useState<string[]>([]);

  // Form state
  const [name, setName] = useState("");
  const [crewName, setCrewName] = useState("");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [bio, setBio] = useState("");
  const [experienceYears, setExperienceYears] = useState("4");
  const [vehicleType, setVehicleType] = useState("");
  const [activeZones, setActiveZones] = useState<string[]>([]);
  const [kitChecklist, setKitChecklist] = useState<WorkerKitItem[]>([]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user) return;
    let active = true;
    authFetch("/api/worker/profile")
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Unable to load worker profile.");
          return;
        }
        const acc = data.user;
        const prof: WorkerProfileRecord | undefined = data.profile;
        setWorkerSlug(data.workerSlug || "");
        setAvailableZones(
          Array.isArray(data.availableZones) ? data.availableZones : []
        );
        setName(acc?.name || "");
        setCrewName(acc?.crewName || "");
        setPhone(acc?.phone || "");
        if (prof) {
          setSpecialty(prof.specialty || "");
          setBio(prof.bio || "");
          setExperienceYears(String(prof.experienceYears ?? 4));
          setVehicleType(prof.vehicleType || "");
          setActiveZones(
            Array.isArray(prof.activeZones) ? prof.activeZones : []
          );
          setKitChecklist(
            Array.isArray(prof.kitChecklist) ? prof.kitChecklist : []
          );
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user, authFetch]);

  const toggleZone = (zone: string) => {
    setActiveZones((prev) =>
      prev.includes(zone) ? prev.filter((z) => z !== zone) : [...prev, zone]
    );
  };

  const toggleKitItem = (id: string) => {
    setKitChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ready: !item.ready } : item
      )
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await authFetch("/api/worker/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          crewName,
          phone,
          specialty,
          bio,
          experienceYears: Number(experienceYears),
          vehicleType,
          activeZones,
          kitChecklist,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save worker profile.");
        return;
      }
      if (data.user) {
        updateSessionUser(data.user, data.token);
      }
      if (data.workerSlug) setWorkerSlug(data.workerSlug);
      setSuccess("CREW PROFILE & KIT READINESS SAVED TO NEON DATABASE.");
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  const readyCount = kitChecklist.filter((k) => k.ready).length;

  return (
    <WorkerPortalShell
      headerAction={
        workerSlug ? (
          <Link
            className="inline-flex items-center gap-2 bg-[#FF4D00] text-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors"
            href={`/workers/${workerSlug}`}
          >
            <span>VIEW LIVE PUBLIC PAGE</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        ) : undefined
      }
      subtitle="Manage your verified decorator identity, public crew card, service zones, and field tool readiness."
      title="CREW PROFILE & IDENTITY"
    >
      {error && (
        <div
          className="border-b border-[#FF4D00] bg-[#FF4D00]/10 px-6 py-3 font-mono text-xs font-bold text-[#FF4D00]"
          role="alert"
        >
          {error}
        </div>
      )}
      {success && (
        <div className="border-b border-[#111111] bg-[#111111] px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase text-white">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#FF4D00]" />
            <span>{success}</span>
          </span>
          <button
            className="text-[#FF4D00] hover:underline cursor-pointer"
            type="button"
            onClick={() => setSuccess("")}
          >
            DISMISS [×]
          </button>
        </div>
      )}

      <div className="p-6">
        {loading ? (
          <div className="border border-[#111111] bg-white p-10 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
            LOADING CREW PROFILE...
          </div>
        ) : (
          <form
            className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]"
            onSubmit={handleSave}
          >
            {/* Left 7 Cols: Identity & Public Bio */}
            <section className="lg:col-span-7 bg-white divide-y divide-[#111111]">
              <div className="bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>01. VERIFIED CREW CREDENTIALS</span>
                <UserSquare2 className="h-4 w-4 text-[#FF4D00]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                <div className="p-5 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="wk-name"
                  >
                    LEAD DECORATOR NAME *
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-name"
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="wk-crew"
                  >
                    CREW / TEAM LABEL *
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-crew"
                    required
                    type="text"
                    value={crewName}
                    onChange={(e) => setCrewName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                <div className="p-5 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="wk-email"
                  >
                    REGISTERED LOGIN EMAIL (LOCKED)
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-zinc-300 bg-zinc-100 px-3 font-mono text-xs text-zinc-500 cursor-not-allowed"
                    disabled
                    id="wk-email"
                    type="email"
                    value={user?.email || ""}
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="wk-phone"
                  >
                    DISPATCH MOBILE NUMBER *
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-phone"
                    placeholder="+91 98100 11223"
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <p className="font-mono text-[10px] text-zinc-500">
                    Used for customer arrival coordination and password recovery.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                <div className="p-5 space-y-1.5 sm:col-span-2">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="wk-specialty"
                  >
                    DECORATION SPECIALTY HEADLINE
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-specialty"
                    type="text"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                  />
                </div>
                <div className="p-5 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="wk-exp"
                  >
                    EXPERIENCE (YRS)
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs tabular-nums text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-exp"
                    max={40}
                    min={0}
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-5 space-y-1.5">
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                  htmlFor="wk-vehicle"
                >
                  CREW VEHICLE &amp; RIGGING CAPACITY
                </label>
                <div className="relative">
                  <Truck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] pl-10 pr-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="wk-vehicle"
                    type="text"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                  />
                </div>
              </div>

              <div className="p-5 space-y-1.5">
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                  htmlFor="wk-bio"
                >
                  PUBLIC DECORATOR BIO
                </label>
                <textarea
                  className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="wk-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <div className="p-5 space-y-3">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                  ACTIVE DELHI NCR COVERAGE ZONES ({activeZones.length} SELECTED)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#111111] bg-[#111111] gap-[1px]">
                  {availableZones.map((zone) => {
                    const selected = activeZones.includes(zone);
                    return (
                      <button
                        key={zone}
                        className={`px-3 py-2.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                          selected
                            ? "bg-[#111111] text-white"
                            : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
                        }`}
                        type="button"
                        onClick={() => toggleZone(zone)}
                      >
                        {selected ? "■ " : "□ "}
                        {zone}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right 5 Cols: Field Kit Checklist & Save Block */}
            <section className="lg:col-span-5 bg-white flex flex-col justify-between">
              <div className="divide-y divide-[#111111]">
                <div className="bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                  <span>02. FIELD KIT READINESS</span>
                  <span className="text-[#FF4D00] tabular-nums">
                    {readyCount}/{kitChecklist.length} READY
                  </span>
                </div>

                <div className="p-5 space-y-2 bg-[#F9F9F8]">
                  <p className="font-mono text-[11px] text-zinc-600">
                    Confirm your wall-safe installation gear before accepting
                    90-minute express dispatches.
                  </p>
                </div>

                <div className="divide-y divide-[#111111]">
                  {kitChecklist.map((item) => (
                    <button
                      key={item.id}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left bg-white hover:bg-[#F9F9F8] transition-colors cursor-pointer"
                      type="button"
                      onClick={() => toggleKitItem(item.id)}
                    >
                      <span className="flex items-center gap-3 font-mono text-xs text-[#111111]">
                        {item.ready ? (
                          <CheckSquare className="h-4 w-4 text-[#FF4D00] shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-zinc-400 shrink-0" />
                        )}
                        <span className={item.ready ? "font-bold" : "text-zinc-500"}>
                          {item.label}
                        </span>
                      </span>
                      <span
                        className={`font-mono text-[10px] font-bold uppercase ${
                          item.ready ? "text-[#111111]" : "text-zinc-400"
                        }`}
                      >
                        {item.ready ? "PACKED" : "MISSING"}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="p-5 bg-[#F9F9F8] space-y-2 font-mono text-xs">
                  <p className="font-bold uppercase text-[#111111]">
                    QUICK ACCOUNT ACTIONS
                  </p>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <Link
                      className="font-bold uppercase text-[#FF4D00] hover:underline"
                      href="/wks/payouts"
                    >
                      UPI / BANK PAYOUTS →
                    </Link>
                    <Link
                      className="font-bold uppercase text-[#111111] hover:text-[#FF4D00] underline underline-offset-4"
                      href="/wks/reset-password"
                    >
                      CHANGE PASSWORD →
                    </Link>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#111111]">
                <button
                  className="w-full py-4 px-6 bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  disabled={saving}
                  type="submit"
                >
                  <Save className="h-4 w-4" />
                  <span>
                    {saving ? "SAVING PROFILE..." : "SAVE CREW PROFILE & KIT →"}
                  </span>
                </button>
              </div>
            </section>
          </form>
        )}
      </div>
    </WorkerPortalShell>
  );
}
