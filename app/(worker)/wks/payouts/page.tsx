"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Building2,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  RefreshCw,
  Send,
} from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { WorkerPortalShell } from "@/components/himnts/worker/WorkerPortalShell";
import type {
  WorkerPayoutMethod,
  WorkerPayoutRequest,
} from "@/lib/admin-types";

interface PayoutConfig {
  payoutMethod: WorkerPayoutMethod;
  upiId: string;
  bankAccountHolder: string;
  bankName: string;
  bankIfsc: string;
  bankAccountLast4: string;
  bankAccountMasked: string;
}

interface JobLedgerItem {
  id: string;
  orderId: string;
  packageTitle: string;
  eventDate: string;
  area: string;
  status: string;
  bookingTotal: number;
  workerShare: number;
  eligibleForPayout: boolean;
}

interface EarningsPayload {
  payoutRatePercent: number;
  grossCompletedValue: number;
  totalEarned: number;
  pendingPipeline: number;
  totalSettled: number;
  processingWithdrawals: number;
  availableBalance: number;
  completedJobsCount: number;
  activeJobsCount: number;
  jobLedger: JobLedgerItem[];
  payoutRequests: WorkerPayoutRequest[];
}

export default function WorkerPayoutsPage() {
  const { authLoading, isAuthenticated, user, authFetch } = useRoleAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [minWithdrawal, setMinWithdrawal] = useState(500);
  const [earnings, setEarnings] = useState<EarningsPayload | null>(null);

  // Payout account config state
  const [payoutMethod, setPayoutMethod] = useState<WorkerPayoutMethod>("UPI");
  const [upiId, setUpiId] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountMasked, setBankAccountMasked] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);

  // Withdrawal request state
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawNotes, setWithdrawNotes] = useState("");
  const [requestingPayout, setRequestingPayout] = useState(false);

  const loadPayoutData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await authFetch("/api/worker/payouts");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load worker payouts.");
        return;
      }
      setMinWithdrawal(data.minWithdrawalAmount ?? 500);
      setEarnings(data.earnings ?? null);
      const cfg: PayoutConfig | undefined = data.payoutConfig;
      if (cfg) {
        setPayoutMethod(cfg.payoutMethod || "UPI");
        setUpiId(cfg.upiId || "");
        setBankAccountHolder(cfg.bankAccountHolder || "");
        setBankName(cfg.bankName || "");
        setBankIfsc(cfg.bankIfsc || "");
        setBankAccountMasked(cfg.bankAccountMasked || "");
      }
      if (
        typeof data.earnings?.availableBalance === "number" &&
        data.earnings.availableBalance >= 500
      ) {
        setWithdrawAmount(String(data.earnings.availableBalance));
      }
    } catch {
      setError("Network error while loading payout ledger.");
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user) return;
    let active = true;
    authFetch("/api/worker/payouts")
      .then(async (res) => {
        if (!active) return;
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Unable to load worker payouts.");
          return;
        }
        setMinWithdrawal(data.minWithdrawalAmount ?? 500);
        setEarnings(data.earnings ?? null);
        const cfg: PayoutConfig | undefined = data.payoutConfig;
        if (cfg) {
          setPayoutMethod(cfg.payoutMethod || "UPI");
          setUpiId(cfg.upiId || "");
          setBankAccountHolder(cfg.bankAccountHolder || "");
          setBankName(cfg.bankName || "");
          setBankIfsc(cfg.bankIfsc || "");
          setBankAccountMasked(cfg.bankAccountMasked || "");
        }
        if (
          typeof data.earnings?.availableBalance === "number" &&
          data.earnings.availableBalance >= 500
        ) {
          setWithdrawAmount(String(data.earnings.availableBalance));
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading payout ledger.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user, authFetch]);

  const handleSavePayoutConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError("");
    setSuccess("");
    try {
      const res = await authFetch("/api/worker/payouts", {
        method: "PATCH",
        body: JSON.stringify({
          payoutMethod,
          upiId,
          bankAccountHolder,
          bankName,
          bankIfsc,
          bankAccountNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save payout method.");
        return;
      }
      if (data.payoutConfig) {
        setBankAccountMasked(data.payoutConfig.bankAccountMasked || "");
        setBankAccountNumber("");
      }
      setSuccess(
        `VERIFIED ${payoutMethod} PAYOUT DESTINATION SAVED TO NEON DATABASE.`
      );
    } catch {
      setError("Network error while saving payout details.");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRequestWithdrawal = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestingPayout(true);
    setError("");
    setSuccess("");
    try {
      const res = await authFetch("/api/worker/payouts", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(withdrawAmount),
          notes: withdrawNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to submit payout request.");
        return;
      }
      if (data.earnings) {
        setEarnings(data.earnings);
        setWithdrawAmount(
          data.earnings.availableBalance >= minWithdrawal
            ? String(data.earnings.availableBalance)
            : ""
        );
      }
      setWithdrawNotes("");
      setSuccess(
        `PAYOUT REQUEST ${data.item?.referenceId} FOR ₹${Number(
          data.item?.amount || 0
        ).toLocaleString("en-IN")} QUEUED FOR SETTLEMENT.`
      );
    } catch {
      setError("Network error while requesting withdrawal.");
    } finally {
      setRequestingPayout(false);
    }
  };

  const handleExportCsv = () => {
    if (!earnings) return;
    const rows = [
      ["Order ID", "Package", "Event Date", "Area", "Status", "Order Total (INR)", "Crew Share (INR)", "Payout Eligible"],
      ...earnings.jobLedger.map((j) => [
        j.orderId,
        `"${j.packageTitle.replace(/"/g, '""')}"`,
        j.eventDate,
        `"${j.area.replace(/"/g, '""')}"`,
        j.status,
        String(j.bookingTotal),
        String(j.workerShare),
        j.eligibleForPayout ? "YES" : "PENDING",
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `himnts-crew-payouts-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasDestination =
    payoutMethod === "UPI"
      ? Boolean(upiId.trim())
      : Boolean(bankAccountMasked && bankIfsc.trim());

  return (
    <WorkerPortalShell
      headerAction={
        <div className="flex items-stretch border border-[#111111] divide-x divide-[#111111]">
          <button
            className="flex items-center gap-2 bg-white px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#F9F9F8] cursor-pointer"
            type="button"
            onClick={handleExportCsv}
          >
            <ArrowDownToLine className="h-3.5 w-3.5 text-[#FF4D00]" />
            <span>EXPORT CSV</span>
          </button>
          <button
            className="flex items-center gap-2 bg-[#F9F9F8] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider hover:bg-white cursor-pointer"
            type="button"
            onClick={loadPayoutData}
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#FF4D00]" />
            <span>SYNC</span>
          </button>
        </div>
      }
      subtitle={`Track your ${earnings?.payoutRatePercent ?? 75}% decorator payout share, configure UPI or IMPS bank details, and request instant crew settlements.`}
      title="EARNINGS & PAYOUT LEDGER"
    >
      {/* 4-Column Financial Telemetry Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-b border-[#111111] bg-[#111111] gap-[1px]">
        {[
          {
            label: "AVAILABLE TO WITHDRAW",
            value: `₹${(earnings?.availableBalance ?? 0).toLocaleString("en-IN")}`,
            note: `Min. ₹${minWithdrawal} withdrawal`,
            accent: true,
          },
          {
            label: "PENDING JOB PIPELINE",
            value: `₹${(earnings?.pendingPipeline ?? 0).toLocaleString("en-IN")}`,
            note: `${earnings?.activeJobsCount ?? 0} active dispatches`,
            accent: false,
          },
          {
            label: "TOTAL CREW EARNINGS",
            value: `₹${(earnings?.totalEarned ?? 0).toLocaleString("en-IN")}`,
            note: `${earnings?.completedJobsCount ?? 0} eligible handovers`,
            accent: false,
          },
          {
            label: "SETTLED & IN-FLIGHT",
            value: `₹${(
              (earnings?.totalSettled ?? 0) +
              (earnings?.processingWithdrawals ?? 0)
            ).toLocaleString("en-IN")}`,
            note: `₹${(earnings?.processingWithdrawals ?? 0).toLocaleString("en-IN")} processing`,
            accent: false,
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white p-5 space-y-1">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {kpi.label}
            </p>
            <p
              className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
                kpi.accent ? "text-[#FF4D00]" : "text-[#111111]"
              }`}
            >
              {kpi.value}
            </p>
            <p className="font-mono text-[11px] text-zinc-500">{kpi.note}</p>
          </div>
        ))}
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
            CALCULATING CREW PAYOUT LEDGER...
          </div>
        ) : (
          <>
            {/* Top 12-Col Split: Payout Destination + Request Withdrawal */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#111111] bg-[#111111] gap-[1px]">
              {/* Left 7 Cols: Payout Destination Setup */}
              <section className="lg:col-span-7 bg-white flex flex-col justify-between">
                <div className="divide-y divide-[#111111]">
                  <div className="bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                    <span>01. PAYOUT DESTINATION (UPI / IMPS BANK)</span>
                    <Building2 className="h-4 w-4 text-[#FF4D00]" />
                  </div>

                  {/* Method Segmented Switch */}
                  <div className="grid grid-cols-2 divide-x divide-[#111111]">
                    {(["UPI", "BANK"] as WorkerPayoutMethod[]).map((mode) => (
                      <button
                        key={mode}
                        className={`py-3.5 font-mono text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                          payoutMethod === mode
                            ? "bg-[#FF4D00] text-white"
                            : "bg-[#F9F9F8] text-[#111111] hover:bg-white"
                        }`}
                        type="button"
                        onClick={() => setPayoutMethod(mode)}
                      >
                        {mode === "UPI"
                          ? "INSTANT UPI TRANSFER"
                          : "BANK ACCOUNT (IMPS / NEFT)"}
                      </button>
                    ))}
                  </div>

                  <form
                    className="divide-y divide-[#111111]"
                    onSubmit={handleSavePayoutConfig}
                  >
                    {payoutMethod === "UPI" ? (
                      <div className="p-5 space-y-2">
                        <label
                          className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                          htmlFor="payout-upi"
                        >
                          VERIFIED UPI ID *
                        </label>
                        <input
                          className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                          id="payout-upi"
                          placeholder="e.g. vikram.decor@okhdfcbank"
                          required
                          type="text"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                        />
                        <p className="font-mono text-[11px] text-zinc-500">
                          Instant T+0 UPI settlements for verified Himnts crews.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                          <div className="p-4 space-y-1.5">
                            <label
                              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                              htmlFor="bank-holder"
                            >
                              ACCOUNT HOLDER NAME *
                            </label>
                            <input
                              className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                              id="bank-holder"
                              required
                              type="text"
                              value={bankAccountHolder}
                              onChange={(e) =>
                                setBankAccountHolder(e.target.value)
                              }
                            />
                          </div>
                          <div className="p-4 space-y-1.5">
                            <label
                              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                              htmlFor="bank-name"
                            >
                              BANK NAME *
                            </label>
                            <input
                              className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                              id="bank-name"
                              placeholder="HDFC Bank / SBI / ICICI"
                              required
                              type="text"
                              value={bankName}
                              onChange={(e) => setBankName(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#111111]">
                          <div className="p-4 space-y-1.5">
                            <label
                              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                              htmlFor="bank-ifsc"
                            >
                              IFSC CODE *
                            </label>
                            <input
                              className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs uppercase text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                              id="bank-ifsc"
                              placeholder="HDFC0001234"
                              required
                              type="text"
                              value={bankIfsc}
                              onChange={(e) =>
                                setBankIfsc(e.target.value.toUpperCase())
                              }
                            />
                          </div>
                          <div className="p-4 space-y-1.5">
                            <label
                              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                              htmlFor="bank-acc"
                            >
                              ACCOUNT NUMBER {bankAccountMasked ? "(UPDATE)" : "*"}
                            </label>
                            <input
                              className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs tabular-nums text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                              id="bank-acc"
                              placeholder={
                                bankAccountMasked || "Enter 9-18 digit account no."
                              }
                              required={!bankAccountMasked}
                              type="text"
                              value={bankAccountNumber}
                              onChange={(e) =>
                                setBankAccountNumber(e.target.value)
                              }
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <button
                      className="w-full py-3.5 px-5 bg-[#111111] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#FF4D00] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                      disabled={savingConfig}
                      type="submit"
                    >
                      <CreditCard className="h-4 w-4" />
                      <span>
                        {savingConfig
                          ? "SAVING DESTINATION..."
                          : `SAVE ${payoutMethod} PAYOUT ACCOUNT →`}
                      </span>
                    </button>
                  </form>
                </div>
              </section>

              {/* Right 5 Cols: Request Settlement Withdrawal */}
              <section className="lg:col-span-5 bg-white flex flex-col justify-between">
                <div className="divide-y divide-[#111111]">
                  <div className="bg-[#111111] text-white px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                    <span>02. REQUEST SETTLEMENT</span>
                    <IndianRupee className="h-4 w-4 text-[#FF4D00]" />
                  </div>

                  <form
                    className="divide-y divide-[#111111]"
                    onSubmit={handleRequestWithdrawal}
                  >
                    <div className="p-5 space-y-1.5 bg-[#F9F9F8] font-mono text-xs">
                      <span className="text-zinc-500 block">
                        ACTIVE PAYOUT DESTINATION
                      </span>
                      <strong className="text-[#111111] block">
                        {hasDestination
                          ? payoutMethod === "UPI"
                            ? `UPI · ${upiId}`
                            : `${bankName} · ${bankAccountMasked} (${bankIfsc})`
                          : "NOT CONFIGURED — SAVE UPI OR BANK ON THE LEFT FIRST"}
                      </strong>
                    </div>

                    <div className="p-5 space-y-1.5">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                        htmlFor="withdraw-amt"
                      >
                        WITHDRAWAL AMOUNT (₹) *
                      </label>
                      <input
                        className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-base font-bold tabular-nums text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="withdraw-amt"
                        max={earnings?.availableBalance ?? 0}
                        min={minWithdrawal}
                        placeholder={`Min ₹${minWithdrawal}`}
                        required
                        type="number"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                      />
                    </div>

                    <div className="p-5 space-y-1.5">
                      <label
                        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-600"
                        htmlFor="withdraw-notes"
                      >
                        SETTLEMENT NOTE (OPTIONAL)
                      </label>
                      <input
                        className="h-10 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-xs text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                        id="withdraw-notes"
                        placeholder="e.g. Weekly crew settlement"
                        type="text"
                        value={withdrawNotes}
                        onChange={(e) => setWithdrawNotes(e.target.value)}
                      />
                    </div>

                    <button
                      className="w-full py-4 px-5 bg-[#FF4D00] text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#111111] transition-colors cursor-pointer disabled:opacity-40 flex items-center justify-center gap-2"
                      disabled={
                        requestingPayout ||
                        !hasDestination ||
                        (earnings?.availableBalance ?? 0) < minWithdrawal
                      }
                      type="submit"
                    >
                      <Send className="h-4 w-4" />
                      <span>
                        {requestingPayout
                          ? "SUBMITTING PAYOUT..."
                          : "REQUEST INSTANT PAYOUT →"}
                      </span>
                    </button>
                  </form>
                </div>
              </section>
            </div>

            {/* Payout Withdrawal History Table */}
            <section className="border border-[#111111] bg-white">
              <div className="border-b border-[#111111] bg-[#F9F9F8] px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>
                  03. PAYOUT SETTLEMENT REQUESTS (
                  {earnings?.payoutRequests.length ?? 0})
                </span>
                <span className="text-zinc-500">IMPS / UPI DISBURSEMENTS</span>
              </div>

              {!earnings || earnings.payoutRequests.length === 0 ? (
                <div className="p-8 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
                  NO WITHDRAWAL REQUESTS YET. COMPLETE DISPATCHES AND SUBMIT YOUR FIRST SETTLEMENT ABOVE.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead>
                      <tr className="border-b border-[#111111] bg-[#F9F9F8] text-zinc-600">
                        <th className="px-4 py-3 font-bold uppercase">REF ID</th>
                        <th className="px-4 py-3 font-bold uppercase">DATE</th>
                        <th className="px-4 py-3 font-bold uppercase">METHOD</th>
                        <th className="px-4 py-3 font-bold uppercase">
                          DESTINATION
                        </th>
                        <th className="px-4 py-3 font-bold uppercase text-right">
                          AMOUNT
                        </th>
                        <th className="px-4 py-3 font-bold uppercase text-right">
                          STATUS
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#111111]">
                      {earnings.payoutRequests.map((req) => (
                        <tr key={req.id} className="hover:bg-[#F9F9F8]">
                          <td className="px-4 py-3 font-bold text-[#111111]">
                            {req.referenceId}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-zinc-600">
                            {req.requestedAt.slice(0, 10)}
                          </td>
                          <td className="px-4 py-3 font-bold">{req.method}</td>
                          <td className="px-4 py-3 text-zinc-700">
                            {req.destination}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums">
                            ₹{req.amount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-right font-bold uppercase">
                            <span
                              className={
                                req.status === "Settled"
                                  ? "text-emerald-700"
                                  : req.status === "Rejected"
                                    ? "text-red-700"
                                    : "text-[#FF4D00]"
                              }
                            >
                              {req.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Job-by-Job Earnings Breakdown */}
            <section className="border border-[#111111] bg-white">
              <div className="border-b border-[#111111] bg-[#F9F9F8] px-5 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>
                  04. JOB-LEVEL EARNINGS BREAKDOWN (
                  {earnings?.jobLedger.length ?? 0} JOBS)
                </span>
                <span className="text-zinc-500">
                  {earnings?.payoutRatePercent ?? 75}% CREW SHARE
                </span>
              </div>

              {!earnings || earnings.jobLedger.length === 0 ? (
                <div className="p-8 text-center font-mono text-xs uppercase tracking-wider text-zinc-500">
                  NO ASSIGNED CREW JOBS FOUND IN LEDGER.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead>
                      <tr className="border-b border-[#111111] bg-[#F9F9F8] text-zinc-600">
                        <th className="px-4 py-3 font-bold uppercase">ORDER</th>
                        <th className="px-4 py-3 font-bold uppercase">
                          DECOR SETUP
                        </th>
                        <th className="px-4 py-3 font-bold uppercase">
                          EVENT DATE
                        </th>
                        <th className="px-4 py-3 font-bold uppercase">STATUS</th>
                        <th className="px-4 py-3 font-bold uppercase text-right">
                          ORDER VALUE
                        </th>
                        <th className="px-4 py-3 font-bold uppercase text-right">
                          CREW PAYOUT
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#111111]">
                      {earnings.jobLedger.map((row) => (
                        <tr key={row.id} className="hover:bg-[#F9F9F8]">
                          <td className="px-4 py-3 font-bold text-[#111111]">
                            {row.orderId}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold block text-[#111111]">
                              {row.packageTitle}
                            </span>
                            <span className="text-[11px] text-zinc-500">
                              {row.area}
                            </span>
                          </td>
                          <td className="px-4 py-3 tabular-nums text-zinc-600">
                            {row.eventDate}
                          </td>
                          <td className="px-4 py-3 font-bold uppercase">
                            <span
                              className={
                                row.eligibleForPayout
                                  ? "text-emerald-700"
                                  : "text-[#FF4D00]"
                              }
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-zinc-600">
                            ₹{row.bookingTotal.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-[#111111]">
                            ₹{row.workerShare.toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </WorkerPortalShell>
  );
}
