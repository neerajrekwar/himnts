"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  HardHat,
  LogOut,
  MapPin,
  Phone,
  QrCode,
  RefreshCw,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerQrScannerModal } from "@/components/himnts/worker/WorkerQrScannerModal";
import type { AdminBooking, BookingWorkflowStatus } from "@/lib/admin-types";

interface WorkerStats {
  assigned: number;
  inProgress: number;
  pickupPending: number;
  completed: number;
}

const WORKER_STATUS_OPTIONS: BookingWorkflowStatus[] = [
  "Stylist Assigned",
  "In Progress",
  "Pickup Pending",
  "Completed",
];

export default function WorkerDispatchDashboardPage() {
  const router = useRouter();
  const { authLoading, isAuthenticated, user, authFetch, logout } = useRoleAuth();

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [stats, setStats] = useState<WorkerStats>({
    assigned: 0,
    inProgress: 0,
    pickupPending: 0,
    completed: 0,
  });
  const [crewLabel, setCrewLabel] = useState("");
  const [filter, setFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [scannerJob, setScannerJob] = useState<AdminBooking | null>(null);
  const [scanSuccessBanner, setScanSuccessBanner] = useState("");

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/worker/bookings");
      if (res.status === 401 || res.status === 403) {
        router.replace("/wks/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load crew dispatch jobs.");
        return;
      }
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      if (data.stats) setStats(data.stats);
      if (data.worker?.crewName) setCrewLabel(data.worker.crewName);
    } catch {
      setError("Network error while fetching dispatch queue.");
    } finally {
      setLoading(false);
    }
  }, [authFetch, router]);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !user) {
      router.replace("/wks/login");
      return;
    }
    if (user.role !== "worker" && user.role !== "admin") {
      router.replace("/wks/login");
      return;
    }
    let active = true;
    authFetch("/api/worker/bookings")
      .then(async (res) => {
        if (!active) return;
        if (res.status === 401 || res.status === 403) {
          router.replace("/wks/login");
          return;
        }
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Failed to load crew dispatch jobs.");
          return;
        }
        setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        if (data.stats) setStats(data.stats);
        if (data.worker?.crewName) setCrewLabel(data.worker.crewName);
      })
      .catch(() => {
        if (active) setError("Network error while fetching dispatch queue.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user, router, authFetch]);

  const updateJob = async (
    id: string,
    payload: {
      status?: BookingWorkflowStatus;
      notes?: string;
      claimJob?: boolean;
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    setBusyId(id);
    setError("");
    try {
      const res = await authFetch("/api/worker/bookings", {
        method: "PATCH",
        body: JSON.stringify({ id, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Unable to update booking status.";
        setError(msg);
        return { ok: false, error: msg };
      }
      await loadJobs();
      return { ok: true };
    } catch {
      const msg = "Network error while updating job.";
      setError(msg);
      return { ok: false, error: msg };
    } finally {
      setBusyId(null);
    }
  };

  const handleQrVerifyAndStart = async (
    job: AdminBooking,
    scannedCode: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const isUnassigned =
      !job.assignedStylist ||
      job.assignedStylist.toLowerCase() === "pending dispatch";
    const stamp = new Date().toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const qrLog = `[QR VERIFIED: ${scannedCode} @ ${stamp}]`;
    const mergedNotes = job.notes?.includes(qrLog)
      ? job.notes
      : job.notes
        ? `${job.notes} · ${qrLog}`
        : qrLog;

    const result = await updateJob(job.id, {
      status: "In Progress",
      claimJob: isUnassigned,
      notes: mergedNotes,
    });

    if (result.ok) {
      setScanSuccessBanner(
        `PACKAGE QR VERIFIED (${scannedCode}) — ORDER ${job.orderId} MARKED IN PROGRESS.`
      );
      setScannerJob(null);
    }
    return result;
  };

  if (authLoading || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center font-mono text-xs uppercase tracking-wider text-zinc-600">
        {authLoading ? "VERIFYING CREW SESSION..." : "REDIRECTING TO /WKS/LOGIN..."}
      </div>
    );
  }

  const visibleJobs = bookings.filter((b) => {
    if (filter === "ALL") return true;
    if (filter === "PENDING") {
      return b.status === "Confirmed" || b.status === "Stylist Assigned";
    }
    return b.status === filter;
  });

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      {/* Sticky Swiss Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#111111] bg-white">
        <div className="flex h-14 items-stretch justify-between divide-x divide-[#111111]">
          <div className="flex items-center gap-3 px-4 sm:px-6">
            <span className="flex h-7 w-7 items-center justify-center bg-[#FF4D00] text-white shrink-0">
              <HardHat className="h-4 w-4" />
            </span>
            <span className="font-mono text-xs sm:text-sm font-bold uppercase tracking-wider">
              HIMNTS {"//"} WORKER DISPATCH
            </span>
          </div>

          <div className="hidden md:flex flex-1 items-center justify-between px-5 font-mono text-xs uppercase tracking-wider">
            <span className="text-zinc-600">
              CREW: <strong className="text-[#111111]">{crewLabel || user.crewName || "ALL NCR"}</strong>
            </span>
            <span className="text-zinc-500">{user.email}</span>
          </div>

          <div className="flex items-stretch divide-x divide-[#111111]">
            <button
              className="flex items-center gap-2 px-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8] cursor-pointer"
              type="button"
              onClick={loadJobs}
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span className="hidden sm:inline">SYNC</span>
            </button>
            <Link
              className="hidden sm:flex items-center px-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8]"
              href="/"
            >
              STOREFRONT
            </Link>
            <button
              className="flex items-center gap-2 bg-[#111111] text-white px-5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF4D00] transition-colors cursor-pointer"
              type="button"
              onClick={async () => {
                await logout();
                router.push("/wks/login");
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>SIGN OUT</span>
            </button>
          </div>
        </div>
      </header>

      {/* KPI Telemetry Matrix */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#111111] bg-[#111111] gap-[1px]">
        {[
          { label: "ASSIGNED / QUEUED", value: stats.assigned, accent: false },
          { label: "IN PROGRESS ON-SITE", value: stats.inProgress, accent: true },
          { label: "PROP PICKUP PENDING", value: stats.pickupPending, accent: false },
          { label: "COMPLETED HANDOVERS", value: stats.completed, accent: false },
        ].map((metric) => (
          <div key={metric.label} className="bg-white p-5 space-y-1.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {metric.label}
            </p>
            <p
              className={`font-mono text-3xl font-bold tabular-nums ${
                metric.accent ? "text-[#FF4D00]" : "text-[#111111]"
              }`}
            >
              {metric.value}
            </p>
          </div>
        ))}
      </section>

      {/* Filter Bar */}
      <div className="border-b border-[#111111] bg-white flex overflow-x-auto divide-x divide-[#111111]">
        {[
          { id: "ALL", label: `ALL JOBS (${bookings.length})` },
          { id: "PENDING", label: "ASSIGNED / OPEN" },
          { id: "In Progress", label: "IN PROGRESS" },
          { id: "Pickup Pending", label: "PICKUP PENDING" },
          { id: "Completed", label: "COMPLETED" },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`px-5 py-3.5 font-mono text-xs font-bold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
              filter === tab.id
                ? "bg-[#111111] text-white"
                : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
            }`}
            type="button"
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="border-b border-[#FF4D00] bg-[#FF4D00]/10 px-6 py-3 font-mono text-xs font-bold text-[#FF4D00]">
          {error}
        </div>
      )}

      {scanSuccessBanner && (
        <div className="border-b border-[#111111] bg-[#111111] px-6 py-3 flex items-center justify-between gap-4 font-mono text-xs font-bold uppercase text-white">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#FF4D00] shrink-0" />
            <span>{scanSuccessBanner}</span>
          </span>
          <button
            className="text-[#FF4D00] hover:underline cursor-pointer"
            type="button"
            onClick={() => setScanSuccessBanner("")}
          >
            DISMISS [×]
          </button>
        </div>
      )}

      {/* Job Execution Grid */}
      <main className="flex-1 p-6">
        {loading ? (
          <div className="border border-[#111111] bg-white p-10 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
            LOADING ASSIGNED FIELD JOBS...
          </div>
        ) : visibleJobs.length === 0 ? (
          <div className="border border-[#111111] bg-white p-10 text-center space-y-2">
            <ClipboardCheck className="h-6 w-6 mx-auto text-[#FF4D00]" />
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
              NO DISPATCH JOBS IN THIS FILTER
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#111111] bg-[#111111] gap-[1px]">
            {visibleJobs.map((job) => {
              const isUnassigned =
                !job.assignedStylist ||
                job.assignedStylist.toLowerCase() === "pending dispatch";
              const noteValue =
                noteDrafts[job.id] !== undefined ? noteDrafts[job.id] : job.notes;

              return (
                <article
                  key={job.id}
                  className="bg-white flex flex-col justify-between"
                >
                  <div>
                    {/* Top Job Bar */}
                    <div className="border-b border-[#111111] px-5 py-3 flex items-center justify-between gap-2 bg-[#F9F9F8] font-mono text-xs font-bold uppercase">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#111111] text-white px-2 py-0.5">
                          {job.orderId}
                        </span>
                        <span className="text-[#FF4D00]">{job.status}</span>
                      </div>
                      <span className="text-zinc-600">{job.assignedStylist}</span>
                    </div>

                    {/* Details */}
                    <div className="p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="text-xl font-black uppercase tracking-tight text-[#111111]">
                            {job.packageTitle}
                          </h2>
                          <p className="font-mono text-xs uppercase text-zinc-500 mt-0.5">
                            {job.categoryName}
                          </p>
                        </div>

                        {job.status !== "Completed" &&
                          job.status !== "Cancelled" && (
                            <button
                              aria-label={`Scan package QR label for ${job.orderId} to mark In Progress`}
                              className={`inline-flex items-center gap-2 rounded-none px-3.5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#FF4D00] ${
                                job.status === "In Progress"
                                  ? "border border-[#111111] bg-[#F9F9F8] text-[#111111] hover:bg-[#111111] hover:text-white"
                                  : "bg-[#FF4D00] text-white hover:bg-[#111111]"
                              }`}
                              disabled={busyId === job.id}
                              type="button"
                              onClick={() => setScannerJob(job)}
                            >
                              <QrCode className="h-4 w-4 shrink-0" />
                              <span>
                                {job.status === "In Progress"
                                  ? "RESCAN PACKAGE QR"
                                  : "SCAN QR → IN PROGRESS"}
                              </span>
                            </button>
                          )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-[#111111] bg-[#F9F9F8] p-3.5 font-mono text-xs">
                        <div className="space-y-1">
                          <span className="text-zinc-500 block">CUSTOMER</span>
                          <span className="font-bold text-[#111111] block">
                            {job.customerName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-zinc-700">
                            <Phone className="h-3 w-3 text-[#FF4D00]" />
                            {job.customerPhone}
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-zinc-500 block">
                            ARRIVAL &amp; VENUE
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#111111]">
                            <Calendar className="h-3 w-3 text-[#FF4D00]" />
                            {job.eventDate} · {job.timeSlot}
                          </span>
                          <span className="inline-flex items-center gap-1 text-zinc-700">
                            <MapPin className="h-3 w-3 text-[#FF4D00]" />
                            {job.area} ({job.pincode})
                          </span>
                        </div>
                      </div>

                      {/* Field Notes */}
                      <div className="space-y-1.5">
                        <label
                          className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                          htmlFor={`notes-${job.id}`}
                        >
                          FIELD / HANDOVER NOTES
                        </label>
                        <div className="flex gap-2">
                          <input
                            className="h-10 flex-1 rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                            id={`notes-${job.id}`}
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [job.id]: e.target.value,
                              }))
                            }
                          />
                          <button
                            className="px-4 border border-[#111111] bg-white hover:bg-[#111111] hover:text-white font-mono text-[11px] font-bold uppercase cursor-pointer transition-colors disabled:opacity-50"
                            disabled={busyId === job.id}
                            type="button"
                            onClick={() =>
                              updateJob(job.id, { notes: noteValue })
                            }
                          >
                            SAVE NOTE
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="border-t border-[#111111] grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[#111111]">
                    {isUnassigned ? (
                      <button
                        className="col-span-2 sm:col-span-4 py-3.5 bg-[#FF4D00] text-white hover:bg-[#111111] font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50"
                        disabled={busyId === job.id}
                        type="button"
                        onClick={() => updateJob(job.id, { claimJob: true })}
                      >
                        CLAIM DISPATCH JOB FOR MY CREW →
                      </button>
                    ) : (
                      WORKER_STATUS_OPTIONS.map((st) => {
                        const isCurrent = job.status === st;
                        return (
                          <button
                            key={st}
                            className={`py-3 px-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1 ${
                              isCurrent
                                ? "bg-[#111111] text-white"
                                : "bg-[#F9F9F8] text-[#111111] hover:bg-[#FF4D00] hover:text-white"
                            }`}
                            disabled={busyId === job.id || isCurrent}
                            type="button"
                            onClick={() => updateJob(job.id, { status: st })}
                          >
                            {isCurrent && (
                              <CheckCircle2 className="h-3 w-3 text-[#FF4D00]" />
                            )}
                            <span>{st}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <WorkerQrScannerModal
        job={scannerJob}
        submitting={Boolean(scannerJob && busyId === scannerJob.id)}
        onClose={() => setScannerJob(null)}
        onVerifyAndStart={handleQrVerifyAndStart}
      />
    </div>
  );
}
