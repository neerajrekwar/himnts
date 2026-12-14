"use client";

import { useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  MapPin,
  Save,
  Zap,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerPortalShell } from "@/components/himnts/worker/WorkerPortalShell";
import type { AdminBooking, WorkerDaySchedule } from "@/lib/admin-types";

export default function WorkerSchedulePage() {
  const { authLoading, isAuthenticated, user, authFetch } = useRoleAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [acceptingExpress, setAcceptingExpress] = useState(true);
  const [maxDailyJobs, setMaxDailyJobs] = useState("4");
  const [dispatchSlots, setDispatchSlots] = useState<string[]>([]);
  const [weeklySchedule, setWeeklySchedule] = useState<WorkerDaySchedule[]>([]);
  const [upcomingJobs, setUpcomingJobs] = useState<AdminBooking[]>([]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user) return;
    let active = true;
    Promise.all([
      authFetch("/api/worker/profile"),
      authFetch("/api/worker/bookings"),
    ])
      .then(async ([profRes, bookRes]) => {
        if (!active) return;
        const profData = await profRes.json();
        if (!active) return;
        if (!profRes.ok) {
          setError(profData.error || "Unable to load shift schedule.");
          return;
        }
        setDispatchSlots(
          Array.isArray(profData.dispatchSlots) ? profData.dispatchSlots : []
        );
        if (profData.profile) {
          setAcceptingExpress(Boolean(profData.profile.acceptingExpress));
          setMaxDailyJobs(String(profData.profile.maxDailyJobs ?? 4));
          setWeeklySchedule(
            Array.isArray(profData.profile.weeklySchedule)
              ? profData.profile.weeklySchedule
              : []
          );
        }
        if (bookRes.ok) {
          const bookData = await bookRes.json();
          if (active && Array.isArray(bookData.bookings)) {
            setUpcomingJobs(
              (bookData.bookings as AdminBooking[]).filter(
                (b) => b.status !== "Completed" && b.status !== "Cancelled"
              )
            );
          }
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading shift availability.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user, authFetch]);

  const toggleDayEnabled = (day: WorkerDaySchedule["day"]) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => (d.day === day ? { ...d, enabled: !d.enabled } : d))
    );
  };

  const toggleDaySlot = (day: WorkerDaySchedule["day"], slot: string) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => {
        if (d.day !== day) return d;
        const exists = d.slots.includes(slot);
        return {
          ...d,
          enabled: true,
          slots: exists
            ? d.slots.filter((s) => s !== slot)
            : [...d.slots, slot],
        };
      })
    );
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const res = await authFetch("/api/worker/profile", {
        method: "PATCH",
        body: JSON.stringify({
          acceptingExpress,
          maxDailyJobs: Number(maxDailyJobs),
          weeklySchedule,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save shift schedule.");
        return;
      }
      setSuccess("WEEKLY SHIFT AVAILABILITY SAVED TO NEON DATABASE.");
    } catch {
      setError("Network error while saving shift schedule.");
    } finally {
      setSaving(false);
    }
  };

  const activeDaysCount = weeklySchedule.filter((d) => d.enabled).length;
  const totalOpenSlots = weeklySchedule.reduce(
    (sum, d) => sum + (d.enabled ? d.slots.length : 0),
    0
  );

  return (
    <WorkerPortalShell
      subtitle="Control your weekly dispatch windows, 90-minute express duty status, and daily job capacity."
      title="SHIFT AVAILABILITY & DISPATCH SLOTS"
    >
      {/* Telemetry Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border-b border-[#111111] bg-[#111111] gap-[1px]">
        <div className="bg-white p-5 flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              EXPRESS 90-MIN DUTY
            </p>
            <p
              className={`font-mono text-2xl font-bold mt-1 ${
                acceptingExpress ? "text-[#FF4D00]" : "text-zinc-500"
              }`}
            >
              {acceptingExpress ? "ON DUTY" : "PAUSED"}
            </p>
          </div>
          <button
            className={`px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider border border-[#111111] cursor-pointer transition-colors ${
              acceptingExpress
                ? "bg-[#111111] text-white hover:bg-[#FF4D00]"
                : "bg-[#FF4D00] text-white hover:bg-[#111111]"
            }`}
            type="button"
            onClick={() => setAcceptingExpress((v) => !v)}
          >
            {acceptingExpress ? "PAUSE DUTY" : "GO ON DUTY"}
          </button>
        </div>

        <div className="bg-white p-5 space-y-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            ACTIVE WEEKLY WINDOWS
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#111111]">
            {activeDaysCount} DAYS · {totalOpenSlots} SLOTS
          </p>
        </div>

        <div className="bg-white p-5 space-y-1">
          <label
            className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500"
            htmlFor="max-daily-jobs"
          >
            MAX JOBS PER DAY CAP
          </label>
          <input
            className="h-9 w-28 rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm font-bold tabular-nums text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
            id="max-daily-jobs"
            max={12}
            min={1}
            type="number"
            value={maxDailyJobs}
            onChange={(e) => setMaxDailyJobs(e.target.value)}
          />
        </div>
      </section>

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

      <div className="p-6 space-y-6">
        {loading ? (
          <div className="border border-[#111111] bg-white p-10 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
            LOADING SHIFT AVAILABILITY MATRIX...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]">
            {/* Left 8 Cols: Weekly Slot Grid */}
            <form
              className="lg:col-span-8 bg-white flex flex-col justify-between"
              onSubmit={handleSaveSchedule}
            >
              <div>
                <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                  <span>01. WEEKLY DISPATCH WINDOW MATRIX</span>
                  <CalendarClock className="h-4 w-4 text-[#FF4D00]" />
                </div>

                <div className="divide-y divide-[#111111]">
                  {weeklySchedule.map((row) => (
                    <div
                      key={row.day}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-[140px]">
                        <button
                          className={`px-3 py-1.5 font-mono text-xs font-bold uppercase border border-[#111111] cursor-pointer transition-colors ${
                            row.enabled
                              ? "bg-[#111111] text-white"
                              : "bg-[#F9F9F8] text-zinc-400"
                          }`}
                          type="button"
                          onClick={() => toggleDayEnabled(row.day)}
                        >
                          {row.day}
                        </button>
                        <span className="font-mono text-[11px] uppercase text-zinc-500">
                          {row.enabled ? "OPEN" : "DAY OFF"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
                        {dispatchSlots.map((slot) => {
                          const active = row.enabled && row.slots.includes(slot);
                          return (
                            <button
                              key={slot}
                              className={`px-2.5 py-2 font-mono text-[11px] font-bold uppercase border transition-colors cursor-pointer ${
                                active
                                  ? "border-[#111111] bg-[#FF4D00] text-white"
                                  : "border-zinc-300 bg-[#F9F9F8] text-zinc-500 hover:border-[#111111] hover:text-[#111111]"
                              }`}
                              type="button"
                              onClick={() => toggleDaySlot(row.day, slot)}
                            >
                              {slot}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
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
                    {saving
                      ? "SAVING SCHEDULE..."
                      : "SAVE SHIFT AVAILABILITY →"}
                  </span>
                </button>
              </div>
            </form>

            {/* Right 4 Cols: Upcoming Committed Dispatches */}
            <aside className="lg:col-span-4 bg-[#F9F9F8] flex flex-col">
              <div className="border-b border-[#111111] bg-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>02. UPCOMING SLOTS ({upcomingJobs.length})</span>
                <Zap className="h-4 w-4 text-[#FF4D00]" />
              </div>

              {upcomingJobs.length === 0 ? (
                <div className="p-8 text-center font-mono text-xs uppercase text-zinc-500">
                  NO UPCOMING LOCKED SLOTS RIGHT NOW.
                </div>
              ) : (
                <div className="divide-y divide-[#111111]">
                  {upcomingJobs.map((job) => (
                    <div key={job.id} className="bg-white p-4 space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase">
                        <span className="bg-[#111111] text-white px-2 py-0.5">
                          {job.orderId}
                        </span>
                        <span className="text-[#FF4D00]">{job.status}</span>
                      </div>
                      <p className="font-bold text-sm uppercase text-[#111111]">
                        {job.packageTitle}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-zinc-700">
                        {job.eventDate} · {job.timeSlot}
                      </p>
                      <p className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                        <MapPin className="h-3 w-3 text-[#FF4D00]" />
                        <span>
                          {job.area} ({job.pincode})
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </WorkerPortalShell>
  );
}
