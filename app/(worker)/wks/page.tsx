"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  HardHat,
  LogOut,
  MapPin,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerQrScannerModal } from "@/components/himnts/worker/WorkerQrScannerModal";
import type {
  AdminBooking,
  BookingWorkflowStatus,
  WorkerDecorationService,
} from "@/lib/admin-types";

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

const SERVICE_CATEGORIES = [
  "Birthday Decor",
  "Anniversary & Proposal",
  "Baby Welcome",
  "Candlelight Setup",
  "Custom Neon",
  "Corporate & Festive",
];

export default function WorkerDispatchDashboardPage() {
  const router = useRouter();
  const { authLoading, isAuthenticated, user, authFetch, logout } = useRoleAuth();

  const [activeView, setActiveView] = useState<"jobs" | "services">("jobs");
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [services, setServices] = useState<WorkerDecorationService[]>([]);
  const [workerSlug, setWorkerSlug] = useState("");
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

  // New Worker Decoration Service form state
  const [svcTitle, setSvcTitle] = useState("");
  const [svcCategory, setSvcCategory] = useState(SERVICE_CATEGORIES[0]);
  const [svcPrice, setSvcPrice] = useState("2499");
  const [svcDuration, setSvcDuration] = useState("60 MIN");
  const [svcSpace, setSvcSpace] = useState("8ft x 8ft wall");
  const [svcInclusions, setSvcInclusions] = useState(
    "150 Metallic Balloons, Warm LED Strip, Wall-Safe Tape, 1 Decorator"
  );
  const [svcZones, setSvcZones] = useState("Dwarka, South Delhi, Gurugram");
  const [svcDescription, setSvcDescription] = useState("");
  const [svcSameDay, setSvcSameDay] = useState(true);
  const [svcBusy, setSvcBusy] = useState(false);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bookingsRes, servicesRes] = await Promise.all([
        authFetch("/api/worker/bookings"),
        authFetch("/api/worker/services"),
      ]);
      if (
        bookingsRes.status === 401 ||
        bookingsRes.status === 403 ||
        servicesRes.status === 401 ||
        servicesRes.status === 403
      ) {
        router.replace("/wks/login");
        return;
      }
      const data = await bookingsRes.json();
      if (!bookingsRes.ok) {
        setError(data.error || "Failed to load crew dispatch jobs.");
        return;
      }
      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
      if (data.stats) setStats(data.stats);
      if (data.worker?.crewName) setCrewLabel(data.worker.crewName);

      if (servicesRes.ok) {
        const svcData = await servicesRes.json();
        setServices(Array.isArray(svcData.items) ? svcData.items : []);
        if (svcData.workerSlug) setWorkerSlug(svcData.workerSlug);
      }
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
    Promise.all([
      authFetch("/api/worker/bookings"),
      authFetch("/api/worker/services"),
    ])
      .then(async ([bookingsRes, servicesRes]) => {
        if (!active) return;
        if (
          bookingsRes.status === 401 ||
          bookingsRes.status === 403 ||
          servicesRes.status === 401 ||
          servicesRes.status === 403
        ) {
          router.replace("/wks/login");
          return;
        }
        const data = await bookingsRes.json();
        if (!active) return;
        if (!bookingsRes.ok) {
          setError(data.error || "Failed to load crew dispatch jobs.");
          return;
        }
        setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        if (data.stats) setStats(data.stats);
        if (data.worker?.crewName) setCrewLabel(data.worker.crewName);

        if (servicesRes.ok) {
          const svcData = await servicesRes.json();
          if (!active) return;
          setServices(Array.isArray(svcData.items) ? svcData.items : []);
          if (svcData.workerSlug) setWorkerSlug(svcData.workerSlug);
        }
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

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setSvcBusy(true);
    setError("");
    try {
      const res = await authFetch("/api/worker/services", {
        method: "POST",
        body: JSON.stringify({
          title: svcTitle,
          category: svcCategory,
          price: Number(svcPrice),
          setupDuration: svcDuration,
          spaceRequired: svcSpace,
          inclusions: svcInclusions,
          serviceZones: svcZones,
          description: svcDescription,
          sameDayAvailable: svcSameDay,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to publish decoration service.");
        return;
      }
      setSvcTitle("");
      setSvcDescription("");
      setScanSuccessBanner(
        `PUBLISHED "${data.item?.title}" TO /WORKERS/${workerSlug || "PROFILE"}.`
      );
      await loadJobs();
    } catch {
      setError("Network error while publishing decoration service.");
    } finally {
      setSvcBusy(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      const res = await authFetch(
        `/api/worker/services?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to remove decoration service.");
        return;
      }
      setServices((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Network error while deleting service.");
    } finally {
      setBusyId(null);
    }
  };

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

          <div className="hidden lg:flex flex-1 items-center justify-between px-5 font-mono text-xs uppercase tracking-wider">
            <span className="text-zinc-600">
              CREW: <strong className="text-[#111111]">{crewLabel || user.crewName || "ALL NCR"}</strong>
            </span>
            <span className="text-zinc-500">{user.email}</span>
          </div>

          <div className="flex items-stretch divide-x divide-[#111111]">
            {workerSlug && (
              <Link
                className="flex items-center gap-1.5 px-4 font-mono text-xs font-bold uppercase tracking-wider bg-[#F9F9F8] text-[#111111] hover:bg-[#FF4D00] hover:text-white transition-colors"
                href={`/workers/${workerSlug}`}
              >
                <span className="hidden sm:inline">MY SERVICE PAGE</span>
                <span className="sm:hidden">MY PAGE</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
            <button
              className="flex items-center gap-2 px-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8] cursor-pointer"
              type="button"
              onClick={loadJobs}
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#FF4D00]" />
              <span className="hidden sm:inline">SYNC</span>
            </button>
            <Link
              className="hidden md:flex items-center px-4 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8]"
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
          { label: "LIVE WORKER SERVICES", value: services.length, accent: false },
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

      {/* Primary Workspace Mode Bar */}
      <div className="border-b border-[#111111] bg-[#F9F9F8] flex flex-wrap items-stretch justify-between divide-x divide-[#111111]">
        <div className="flex divide-x divide-[#111111]">
          <button
            className={`px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
              activeView === "jobs"
                ? "bg-[#FF4D00] text-white"
                : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
            }`}
            type="button"
            onClick={() => setActiveView("jobs")}
          >
            01 // DISPATCH JOBS ({bookings.length})
          </button>
          <button
            className={`px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
              activeView === "services"
                ? "bg-[#FF4D00] text-white"
                : "bg-white text-[#111111] hover:bg-[#F9F9F8]"
            }`}
            type="button"
            onClick={() => setActiveView("services")}
          >
            02 // MY DECORATION SERVICES ({services.length})
          </button>
        </div>

        {workerSlug && (
          <Link
            className="hidden sm:flex items-center gap-2 px-5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-700 hover:text-[#FF4D00]"
            href={`/workers/${workerSlug}`}
          >
            <span>PUBLIC URL: /WORKERS/{workerSlug.toUpperCase()}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Filter Bar (Jobs View Only) */}
      {activeView === "jobs" && (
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
      )}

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

      {/* Workspace Content */}
      <main className="flex-1 p-6">
        {activeView === "services" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]">
            {/* Left 5 Cols: Publish New Worker Decoration Service */}
            <section className="lg:col-span-5 bg-white flex flex-col justify-between">
              <div>
                <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                  <span>PUBLISH EXCLUSIVE DECORATION SERVICE</span>
                  <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
                </div>

                <form
                  className="divide-y divide-[#111111]"
                  onSubmit={handleCreateService}
                >
                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="svc-title"
                    >
                      SERVICE TITLE *
                    </label>
                    <input
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="svc-title"
                      placeholder="E.G. LUXE CHROME RING + NEON BACKDROP"
                      required
                      type="text"
                      value={svcTitle}
                      onChange={(e) => setSvcTitle(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-[#111111]">
                    <div className="p-4 space-y-1.5">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                        htmlFor="svc-category"
                      >
                        CATEGORY
                      </label>
                      <select
                        className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="svc-category"
                        value={svcCategory}
                        onChange={(e) => setSvcCategory(e.target.value)}
                      >
                        {SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                        htmlFor="svc-price"
                      >
                        FIXED PRICE (₹) *
                      </label>
                      <input
                        className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="svc-price"
                        max={250000}
                        min={499}
                        required
                        type="number"
                        value={svcPrice}
                        onChange={(e) => setSvcPrice(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-[#111111]">
                    <div className="p-4 space-y-1.5">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                        htmlFor="svc-duration"
                      >
                        SETUP DURATION
                      </label>
                      <input
                        className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="svc-duration"
                        type="text"
                        value={svcDuration}
                        onChange={(e) => setSvcDuration(e.target.value)}
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                        htmlFor="svc-space"
                      >
                        SPACE REQUIRED
                      </label>
                      <input
                        className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="svc-space"
                        type="text"
                        value={svcSpace}
                        onChange={(e) => setSvcSpace(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="svc-inclusions"
                    >
                      TECHNICAL INCLUSIONS (COMMA SEPARATED)
                    </label>
                    <input
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="svc-inclusions"
                      type="text"
                      value={svcInclusions}
                      onChange={(e) => setSvcInclusions(e.target.value)}
                    />
                  </div>

                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="svc-zones"
                    >
                      DELHI NCR SERVICE ZONES (COMMA SEPARATED)
                    </label>
                    <input
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="svc-zones"
                      type="text"
                      value={svcZones}
                      onChange={(e) => setSvcZones(e.target.value)}
                    />
                  </div>

                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="svc-desc"
                    >
                      EXECUTION BRIEF
                    </label>
                    <textarea
                      className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="svc-desc"
                      placeholder="Wall-safe mounting details, color options, prop rental duration..."
                      rows={2}
                      value={svcDescription}
                      onChange={(e) => setSvcDescription(e.target.value)}
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between bg-[#F9F9F8]">
                    <label
                      className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111] cursor-pointer"
                      htmlFor="svc-sameday"
                    >
                      90-MIN SAME-DAY DISPATCH READY
                    </label>
                    <input
                      checked={svcSameDay}
                      className="h-4 w-4 accent-[#FF4D00] cursor-pointer"
                      id="svc-sameday"
                      type="checkbox"
                      onChange={(e) => setSvcSameDay(e.target.checked)}
                    />
                  </div>

                  <button
                    className="w-full py-4 bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                    disabled={svcBusy}
                    type="submit"
                  >
                    {svcBusy
                      ? "PUBLISHING TO WORKER PAGE..."
                      : "PUBLISH DECORATION SERVICE →"}
                  </button>
                </form>
              </div>
            </section>

            {/* Right 7 Cols: Live Services on /workers/[slug] */}
            <section className="lg:col-span-7 bg-[#F9F9F8] flex flex-col">
              <div className="border-b border-[#111111] bg-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>
                  ACTIVE SERVICES ON YOUR WORKER PAGE ({services.length})
                </span>
                {workerSlug && (
                  <Link
                    className="inline-flex items-center gap-1 text-[#FF4D00] hover:underline"
                    href={`/workers/${workerSlug}`}
                  >
                    <span>OPEN LIVE PAGE</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {services.length === 0 ? (
                <div className="p-10 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
                  NO EXCLUSIVE SERVICES PUBLISHED YET. ADD YOUR FIRST DECORATION SETUP ON THE LEFT.
                </div>
              ) : (
                <div className="divide-y divide-[#111111]">
                  {services.map((svc) => (
                    <article
                      key={svc.id}
                      className="bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase">
                          <span className="bg-[#111111] text-white px-2 py-0.5">
                            {svc.sku}
                          </span>
                          <span className="text-[#FF4D00]">{svc.category}</span>
                          <span className="text-zinc-500">
                            • {svc.setupDuration}
                          </span>
                          {svc.sameDayAvailable && (
                            <span className="border border-[#111111] px-1.5 py-0.5 text-[10px]">
                              SAME-DAY
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-black uppercase tracking-tight text-[#111111]">
                          {svc.title}
                        </h3>
                        <p className="font-mono text-xs text-zinc-600">
                          {svc.inclusions.join(" · ")}
                        </p>
                        <p className="font-mono text-[11px] uppercase text-zinc-500">
                          ZONES: {svc.serviceZones.join(", ")}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                        <div className="text-right">
                          <p className="font-mono text-xl font-bold text-[#111111]">
                            ₹{svc.price.toLocaleString("en-IN")}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-400 line-through">
                            ₹{svc.mrp.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <button
                          className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F9F9F8] px-3 py-2 font-mono text-[11px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                          disabled={busyId === svc.id}
                          type="button"
                          onClick={() => handleDeleteService(svc.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#FF4D00]" />
                          <span>REMOVE</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : loading ? (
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
