"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  LifeBuoy,
  MapPin,
  PhoneCall,
  Send,
  ShieldCheck,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerPortalShell } from "@/components/himnts/worker/WorkerPortalShell";
import type {
  WorkerSupportCategory,
  WorkerSupportTicket,
} from "@/lib/admin-types";

const CATEGORIES: { value: WorkerSupportCategory; label: string }[] = [
  { value: "PROP_SHORTAGE", label: "PROP / BALLOON SHORTAGE" },
  { value: "VENUE_DELAY", label: "CUSTOMER GATE / VENUE DELAY" },
  { value: "PAYOUT_QUERY", label: "PAYOUT / SETTLEMENT QUERY" },
  { value: "SAFETY_INCIDENT", label: "WALL-SAFE / ON-SITE INCIDENT" },
  { value: "APP_ISSUE", label: "QR SCANNER / PORTAL ISSUE" },
];

const FIELD_SOPS = [
  {
    index: "01",
    title: "WALL-SAFE 3M ADHESIVE STANDARD",
    detail:
      "Never use nails, screws, or cello tape on interior emulsion paint. Use 3M low-tack mounting strips or weighted freestanding 7ft frames.",
  },
  {
    index: "02",
    title: "QR ARRIVAL SCAN BEFORE SETUP",
    detail:
      "Always scan the package label QR code on the /wks dispatch card immediately on venue entry to timestamp setup start and unlock handover.",
  },
  {
    index: "03",
    title: "RENTED PROP PICKUP PROTOCOL",
    detail:
      "Mark jobs 'Pickup Pending' whenever neon signs, sequin frames, or curved stands are left on-site; complete next-day pickup within 24 hours.",
  },
];

interface OrderRef {
  orderId: string;
  packageTitle: string;
  eventDate: string;
  status: string;
}

export default function WorkerSupportPage() {
  const { authLoading, isAuthenticated, user, authFetch } = useRoleAuth();

  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<WorkerSupportTicket[]>([]);
  const [recentOrders, setRecentOrders] = useState<OrderRef[]>([]);
  const [opsHotline, setOpsHotline] = useState("+91 98100 00000");
  const [studioAddress, setStudioAddress] = useState(
    "Sector 12 Styling Studio, Dwarka, New Delhi"
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Ticket form
  const [category, setCategory] =
    useState<WorkerSupportCategory>("PROP_SHORTAGE");
  const [priority, setPriority] = useState<"Standard" | "Urgent">("Standard");
  const [orderId, setOrderId] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const loadSupport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/worker/support");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load ops support desk.");
        return;
      }
      setTickets(Array.isArray(data.tickets) ? data.tickets : []);
      setRecentOrders(
        Array.isArray(data.recentOrders) ? data.recentOrders : []
      );
      if (data.opsHotline) setOpsHotline(data.opsHotline);
      if (data.studioAddress) setStudioAddress(data.studioAddress);
    } catch {
      setError("Network error while loading support desk.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user) return;
    let active = true;
    authFetch("/api/worker/support")
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Unable to load ops support desk.");
          return;
        }
        setTickets(Array.isArray(data.tickets) ? data.tickets : []);
        setRecentOrders(
          Array.isArray(data.recentOrders) ? data.recentOrders : []
        );
        if (data.opsHotline) setOpsHotline(data.opsHotline);
        if (data.studioAddress) setStudioAddress(data.studioAddress);
      })
      .catch(() => {
        if (active) setError("Network error while loading support desk.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user, authFetch]);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const res = await authFetch("/api/worker/support", {
        method: "POST",
        body: JSON.stringify({
          category,
          priority,
          orderId,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to log ops escalation ticket.");
        return;
      }
      setSubject("");
      setMessage("");
      setOrderId("");
      setSuccess(
        `ESCALATION TICKET ${data.item?.id?.toUpperCase()} LOGGED WITH DELHI NCR OPS DESK.`
      );
      await loadSupport();
    } catch {
      setError("Network error while submitting escalation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkerPortalShell
      subtitle="Field SOP standards, emergency dispatch contacts, and live on-site escalation tickets."
      title="FIELD OPS SUPPORT & SOPs"
    >
      {/* Ops Hotline Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 border-b border-[#111111] bg-[#111111] gap-[1px]">
        <div className="bg-white p-5 space-y-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            DISPATCH CONTROL HOTLINE
          </p>
          <p className="inline-flex items-center gap-2 font-mono text-lg font-bold text-[#FF4D00]">
            <PhoneCall className="h-4 w-4" />
            <span>{opsHotline}</span>
          </p>
        </div>
        <div className="bg-white p-5 space-y-1 md:col-span-2">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
            CENTRAL PROP WAREHOUSE &amp; PICKUP HUB
          </p>
          <p className="inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-bold text-[#111111]">
            <MapPin className="h-4 w-4 text-[#FF4D00] shrink-0" />
            <span>{studioAddress}</span>
          </p>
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
        {/* Field SOP 3-Column Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 border border-[#111111] bg-[#111111] gap-[1px]">
          {FIELD_SOPS.map((sop) => (
            <article key={sop.index} className="bg-white p-5 space-y-2">
              <div className="flex items-center justify-between font-mono text-xs font-bold uppercase">
                <span className="text-[#FF4D00]">SOP {sop.index}</span>
                <ShieldCheck className="h-4 w-4 text-[#111111]" />
              </div>
              <h2 className="text-base font-black uppercase tracking-tight text-[#111111]">
                {sop.title}
              </h2>
              <p className="font-mono text-xs text-zinc-600 leading-relaxed">
                {sop.detail}
              </p>
            </article>
          ))}
        </section>

        {/* Escalation Form + Ticket History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]">
          <section className="lg:col-span-5 bg-white">
            <div className="border-b border-[#111111] bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
              <span>LOG FIELD ESCALATION TICKET</span>
              <AlertTriangle className="h-4 w-4 text-[#FF4D00]" />
            </div>

            <form
              className="divide-y divide-[#111111]"
              onSubmit={handleSubmitTicket}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                <div className="p-4 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="sup-cat"
                  >
                    CATEGORY *
                  </label>
                  <select
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="sup-cat"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as WorkerSupportCategory)
                    }
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-4 space-y-1.5">
                  <label
                    className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                    htmlFor="sup-prio"
                  >
                    PRIORITY
                  </label>
                  <select
                    className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                    id="sup-prio"
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as "Standard" | "Urgent")
                    }
                  >
                    <option value="Standard">STANDARD</option>
                    <option value="Urgent">URGENT (ON-SITE NOW)</option>
                  </select>
                </div>
              </div>

              <div className="p-4 space-y-1.5">
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                  htmlFor="sup-order"
                >
                  LINKED ORDER ID (OPTIONAL)
                </label>
                <select
                  className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-2 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="sup-order"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                >
                  <option value="">— GENERAL / NO SPECIFIC ORDER —</option>
                  {recentOrders.map((ord) => (
                    <option key={ord.orderId} value={ord.orderId}>
                      {ord.orderId} · {ord.packageTitle} ({ord.eventDate})
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 space-y-1.5">
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                  htmlFor="sup-subject"
                >
                  ISSUE SUMMARY *
                </label>
                <input
                  className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="sup-subject"
                  placeholder="e.g. Society gate entry delayed by 20 mins"
                  required
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="p-4 space-y-1.5">
                <label
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                  htmlFor="sup-msg"
                >
                  FIELD DETAILS *
                </label>
                <textarea
                  className="w-full rounded-none border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                  id="sup-msg"
                  placeholder="Describe missing items, customer phone status, or backup crew needed..."
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <button
                className="w-full py-4 px-5 bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                disabled={submitting}
                type="submit"
              >
                <Send className="h-4 w-4" />
                <span>
                  {submitting
                    ? "DISPATCHING TICKET..."
                    : "SUBMIT OPS ESCALATION →"}
                </span>
              </button>
            </form>
          </section>

          <section className="lg:col-span-7 bg-[#F9F9F8] flex flex-col">
            <div className="border-b border-[#111111] bg-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
              <span>MY ESCALATION TICKET LOG ({tickets.length})</span>
              <LifeBuoy className="h-4 w-4 text-[#FF4D00]" />
            </div>

            {loading ? (
              <div className="p-10 text-center font-mono text-xs uppercase text-zinc-500">
                LOADING SUPPORT HISTORY...
              </div>
            ) : tickets.length === 0 ? (
              <div className="p-10 text-center font-mono text-xs uppercase text-zinc-500">
                NO ESCALATION TICKETS LOGGED. ALL DISPATCHES RUNNING NOMINALLY.
              </div>
            ) : (
              <div className="divide-y divide-[#111111]">
                {tickets.map((tkt) => (
                  <article key={tkt.id} className="bg-white p-5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold uppercase">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#111111] text-white px-2 py-0.5">
                          {tkt.id.toUpperCase()}
                        </span>
                        <span className="text-[#FF4D00]">{tkt.status}</span>
                        {tkt.priority === "Urgent" && (
                          <span className="text-red-700">· URGENT</span>
                        )}
                        {tkt.orderId && (
                          <span className="text-zinc-600">
                            · ORDER {tkt.orderId}
                          </span>
                        )}
                      </div>
                      <span className="tabular-nums text-zinc-500">
                        {tkt.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="text-base font-black uppercase tracking-tight text-[#111111]">
                      {tkt.subject}
                    </h3>
                    <p className="font-mono text-xs text-zinc-600">
                      {tkt.message}
                    </p>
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
