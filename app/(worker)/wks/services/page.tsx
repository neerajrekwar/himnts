"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerPortalShell } from "@/components/himnts/worker/WorkerPortalShell";
import type { WorkerDecorationService } from "@/lib/admin-types";

const SERVICE_CATEGORIES = [
  "Birthday Decor",
  "Anniversary & Proposal",
  "Baby Welcome",
  "Candlelight Setup",
  "Custom Neon",
  "Wedding & Haldi",
  "Corporate & Festive",
];

export default function WorkerServicesPage() {
  const { authLoading, isAuthenticated, user, authFetch } = useRoleAuth();

  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<WorkerDecorationService[]>([]);
  const [workerSlug, setWorkerSlug] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(SERVICE_CATEGORIES[0]);
  const [price, setPrice] = useState("2499");
  const [duration, setDuration] = useState("60 MIN");
  const [space, setSpace] = useState("8ft x 8ft wall");
  const [inclusions, setInclusions] = useState(
    "150 Metallic Balloons, Warm LED Strip, Wall-Safe Tape, 1 Decorator"
  );
  const [zones, setZones] = useState("Dwarka, South Delhi, Gurugram");
  const [description, setDescription] = useState("");
  const [sameDay, setSameDay] = useState(true);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/worker/services");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load your decoration services.");
        return;
      }
      setServices(Array.isArray(data.items) ? data.items : []);
      if (data.workerSlug) setWorkerSlug(data.workerSlug);
    } catch {
      setError("Network error while loading decoration services.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user) return;
    let active = true;
    authFetch("/api/worker/services")
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Failed to load your decoration services.");
          return;
        }
        setServices(Array.isArray(data.items) ? data.items : []);
        if (data.workerSlug) setWorkerSlug(data.workerSlug);
      })
      .catch(() => {
        if (active) setError("Network error while loading decoration services.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user, authFetch]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const res = await authFetch("/api/worker/services", {
        method: "POST",
        body: JSON.stringify({
          title,
          category,
          price: Number(price),
          setupDuration: duration,
          spaceRequired: space,
          inclusions,
          serviceZones: zones,
          description,
          sameDayAvailable: sameDay,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to publish decoration service.");
        return;
      }
      setTitle("");
      setDescription("");
      setSuccess(
        `PUBLISHED "${data.item?.title}" LIVE TO /WORKERS/${workerSlug.toUpperCase()}.`
      );
      await loadServices();
    } catch {
      setError("Network error while publishing decoration service.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError("");
    try {
      const res = await authFetch(
        `/api/worker/services?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to remove service.");
        return;
      }
      setServices((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Network error while removing service.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <WorkerPortalShell
      headerAction={
        <div className="flex items-stretch border border-[#111111] divide-x divide-[#111111]">
          {workerSlug && (
            <Link
              className="flex items-center gap-1.5 bg-[#FF4D00] text-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors"
              href={`/workers/${workerSlug}`}
            >
              <span>OPEN /WORKERS/{workerSlug.toUpperCase()}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            className="flex items-center gap-2 bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8] cursor-pointer"
            type="button"
            onClick={loadServices}
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#FF4D00]" />
            <span>SYNC</span>
          </button>
        </div>
      }
      subtitle="Publish and manage exclusive decoration packages displayed on your public professional showcase page."
      title="MY DECORATION SERVICES"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]">
          {/* Left 5 Cols: Publish Form */}
          <section className="lg:col-span-5 bg-white flex flex-col justify-between">
            <div>
              <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>PUBLISH NEW DECORATION SETUP</span>
                <Plus className="h-3.5 w-3.5 text-[#FF4D00]" />
              </div>

              <form className="divide-y divide-[#111111]" onSubmit={handlePublish}>
                <div className="p-4 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="ws-title"
                  >
                    SERVICE TITLE *
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="ws-title"
                    placeholder="E.G. LUXE CHROME RING + NEON BACKDROP"
                    required
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 divide-x divide-[#111111]">
                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="ws-category"
                    >
                      CATEGORY
                    </label>
                    <select
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="ws-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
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
                      htmlFor="ws-price"
                    >
                      FIXED PRICE (₹) *
                    </label>
                    <input
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs tabular-nums text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="ws-price"
                      max={250000}
                      min={499}
                      required
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-[#111111]">
                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="ws-duration"
                    >
                      SETUP DURATION
                    </label>
                    <input
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="ws-duration"
                      type="text"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <label
                      className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                      htmlFor="ws-space"
                    >
                      SPACE REQUIRED
                    </label>
                    <input
                      className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                      id="ws-space"
                      type="text"
                      value={space}
                      onChange={(e) => setSpace(e.target.value)}
                    />
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="ws-inclusions"
                  >
                    TECHNICAL INCLUSIONS (COMMA SEPARATED)
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="ws-inclusions"
                    type="text"
                    value={inclusions}
                    onChange={(e) => setInclusions(e.target.value)}
                  />
                </div>

                <div className="p-4 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="ws-zones"
                  >
                    SERVICE ZONES (COMMA SEPARATED)
                  </label>
                  <input
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="ws-zones"
                    type="text"
                    value={zones}
                    onChange={(e) => setZones(e.target.value)}
                  />
                </div>

                <div className="p-4 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="ws-desc"
                  >
                    EXECUTION BRIEF
                  </label>
                  <textarea
                    className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="ws-desc"
                    placeholder="Wall-safe mounting details, color customization, next-day prop pickup..."
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="p-4 flex items-center justify-between bg-[#F9F9F8]">
                  <label
                    className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111] cursor-pointer"
                    htmlFor="ws-sameday"
                  >
                    90-MIN SAME-DAY DISPATCH READY
                  </label>
                  <input
                    checked={sameDay}
                    className="h-4 w-4 accent-[#FF4D00] cursor-pointer"
                    id="ws-sameday"
                    type="checkbox"
                    onChange={(e) => setSameDay(e.target.checked)}
                  />
                </div>

                <button
                  className="w-full py-4 bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50"
                  disabled={submitting}
                  type="submit"
                >
                  {submitting
                    ? "PUBLISHING SERVICE..."
                    : "PUBLISH DECORATION SERVICE →"}
                </button>
              </form>
            </div>
          </section>

          {/* Right 7 Cols: Live Services Catalog */}
          <section className="lg:col-span-7 bg-[#F9F9F8] flex flex-col">
            <div className="border-b border-[#111111] bg-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
              <span>LIVE SERVICES ON YOUR PUBLIC PAGE ({services.length})</span>
              {workerSlug && (
                <Link
                  className="inline-flex items-center gap-1 text-[#FF4D00] hover:underline"
                  href={`/workers/${workerSlug}`}
                >
                  <span>PREVIEW</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {loading ? (
              <div className="p-10 text-center font-mono text-xs uppercase text-zinc-500">
                LOADING YOUR PUBLISHED SERVICES...
              </div>
            ) : services.length === 0 ? (
              <div className="p-10 text-center font-mono text-xs uppercase text-zinc-500">
                NO EXCLUSIVE DECORATION SERVICES PUBLISHED YET.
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
                          · {svc.setupDuration}
                        </span>
                        {svc.sameDayAvailable && (
                          <span className="text-[#111111]">· SAME-DAY</span>
                        )}
                      </div>
                      <h2 className="text-lg font-black uppercase tracking-tight text-[#111111]">
                        {svc.title}
                      </h2>
                      <p className="font-mono text-xs text-zinc-600">
                        {svc.inclusions.join(" · ")}
                      </p>
                      <p className="font-mono text-[11px] uppercase text-zinc-500">
                        ZONES: {svc.serviceZones.join(", ")}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-xl font-bold tabular-nums text-[#111111]">
                          ₹{svc.price.toLocaleString("en-IN")}
                        </p>
                        <p className="font-mono text-[11px] tabular-nums text-zinc-400 line-through">
                          ₹{svc.mrp.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <button
                        className="inline-flex items-center gap-1.5 border border-[#111111] bg-[#F9F9F8] px-3 py-2 font-mono text-[11px] font-bold uppercase text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                        disabled={busyId === svc.id}
                        type="button"
                        onClick={() => handleDelete(svc.id)}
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
      </div>
    </WorkerPortalShell>
  );
}
