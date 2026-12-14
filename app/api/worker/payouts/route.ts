import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import {
  computeWorkerEarnings,
  getOrBuildWorkerProfile,
  readAdminDb,
  writeAdminDb,
} from "@/lib/admin-store";
import type {
  WorkerPayoutMethod,
  WorkerPayoutRequest,
} from "@/lib/admin-types";

const UPI_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const MIN_WITHDRAWAL_INR = 500;

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const account = db.accounts.find((a) => a.id === auth.session.accountId);
  if (!account) {
    return NextResponse.json(
      { error: "Worker account not found." },
      { status: 404 }
    );
  }

  const profile = getOrBuildWorkerProfile(db, account);
  const earnings = computeWorkerEarnings(db, {
    id: account.id,
    role: account.role,
    crewName: account.crewName,
    name: account.name,
  });

  return NextResponse.json({
    minWithdrawalAmount: MIN_WITHDRAWAL_INR,
    payoutConfig: {
      payoutMethod: profile.payoutMethod,
      upiId: profile.upiId,
      bankAccountHolder: profile.bankAccountHolder,
      bankName: profile.bankName,
      bankIfsc: profile.bankIfsc,
      bankAccountLast4: profile.bankAccountLast4,
      bankAccountMasked: profile.bankAccountMasked,
    },
    earnings,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    payoutMethod?: unknown;
    upiId?: unknown;
    bankAccountHolder?: unknown;
    bankName?: unknown;
    bankIfsc?: unknown;
    bankAccountNumber?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const method: WorkerPayoutMethod =
    body.payoutMethod === "BANK" ? "BANK" : "UPI";

  const db = await readAdminDb();
  const account = db.accounts.find((a) => a.id === auth.session.accountId);
  if (!account) {
    return NextResponse.json(
      { error: "Worker account not found." },
      { status: 404 }
    );
  }

  const currentProfile = getOrBuildWorkerProfile(db, account);
  let nextUpiId = currentProfile.upiId;
  let nextHolder = currentProfile.bankAccountHolder;
  let nextBankName = currentProfile.bankName;
  let nextIfsc = currentProfile.bankIfsc;
  let nextLast4 = currentProfile.bankAccountLast4;
  let nextMasked = currentProfile.bankAccountMasked;

  if (method === "UPI") {
    const rawUpi =
      typeof body.upiId === "string" ? body.upiId.trim().toLowerCase() : "";
    if (!UPI_REGEX.test(rawUpi)) {
      return NextResponse.json(
        {
          error:
            "Enter a valid UPI ID (e.g. vikram.decor@okhdfcbank or 9810011223@ybl).",
        },
        { status: 400 }
      );
    }
    nextUpiId = rawUpi;
  } else {
    const holder =
      typeof body.bankAccountHolder === "string"
        ? body.bankAccountHolder.trim().slice(0, 80)
        : "";
    const bankName =
      typeof body.bankName === "string"
        ? body.bankName.trim().slice(0, 80)
        : "";
    const ifsc =
      typeof body.bankIfsc === "string"
        ? body.bankIfsc.trim().toUpperCase()
        : "";
    const rawAccNum =
      typeof body.bankAccountNumber === "string"
        ? body.bankAccountNumber.replace(/\D/g, "")
        : "";

    if (holder.length < 2) {
      return NextResponse.json(
        { error: "Account holder name is required." },
        { status: 400 }
      );
    }
    if (bankName.length < 2) {
      return NextResponse.json(
        { error: "Bank name is required." },
        { status: 400 }
      );
    }
    if (!IFSC_REGEX.test(ifsc)) {
      return NextResponse.json(
        { error: "Enter a valid 11-character IFSC code (e.g. HDFC0001234)." },
        { status: 400 }
      );
    }
    if (rawAccNum.length > 0) {
      if (rawAccNum.length < 9 || rawAccNum.length > 18) {
        return NextResponse.json(
          { error: "Bank account number must be 9 to 18 digits." },
          { status: 400 }
        );
      }
      nextLast4 = rawAccNum.slice(-4);
      nextMasked = `${"X".repeat(Math.max(4, rawAccNum.length - 4))}${nextLast4}`;
    } else if (!currentProfile.bankAccountLast4) {
      return NextResponse.json(
        { error: "Please enter your 9–18 digit bank account number." },
        { status: 400 }
      );
    }

    nextHolder = holder;
    nextBankName = bankName;
    nextIfsc = ifsc;
  }

  const updatedProfile = {
    ...currentProfile,
    workerId: account.id,
    payoutMethod: method,
    upiId: nextUpiId,
    bankAccountHolder: nextHolder,
    bankName: nextBankName,
    bankIfsc: nextIfsc,
    bankAccountLast4: nextLast4,
    bankAccountMasked: nextMasked,
    updatedAt: new Date().toISOString(),
  };

  const profiles = [...(db.workerProfiles ?? [])];
  const pIdx = profiles.findIndex((p) => p.workerId === account.id);
  if (pIdx >= 0) {
    profiles[pIdx] = updatedProfile;
  } else {
    profiles.unshift(updatedProfile);
  }
  db.workerProfiles = profiles;
  await writeAdminDb(db);

  return NextResponse.json({
    payoutConfig: {
      payoutMethod: updatedProfile.payoutMethod,
      upiId: updatedProfile.upiId,
      bankAccountHolder: updatedProfile.bankAccountHolder,
      bankName: updatedProfile.bankName,
      bankIfsc: updatedProfile.bankIfsc,
      bankAccountLast4: updatedProfile.bankAccountLast4,
      bankAccountMasked: updatedProfile.bankAccountMasked,
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { amount?: unknown; notes?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const amount = Math.round(Number(body.amount));
  const notes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 180) : "";

  if (!Number.isFinite(amount) || amount < MIN_WITHDRAWAL_INR) {
    return NextResponse.json(
      { error: `Minimum payout request amount is ₹${MIN_WITHDRAWAL_INR}.` },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const account = db.accounts.find((a) => a.id === auth.session.accountId);
  if (!account) {
    return NextResponse.json(
      { error: "Worker account not found." },
      { status: 404 }
    );
  }

  const profile = getOrBuildWorkerProfile(db, account);
  const destination =
    profile.payoutMethod === "UPI"
      ? profile.upiId
      : profile.bankAccountLast4 && profile.bankIfsc
        ? `${profile.bankName} (${profile.bankAccountMasked} · ${profile.bankIfsc})`
        : "";

  if (!destination) {
    return NextResponse.json(
      {
        error:
          "Save a verified UPI ID or Bank Account first before requesting a payout.",
      },
      { status: 400 }
    );
  }

  const earnings = computeWorkerEarnings(db, {
    id: account.id,
    role: account.role,
    crewName: account.crewName,
    name: account.name,
  });

  if (amount > earnings.availableBalance) {
    return NextResponse.json(
      {
        error: `Requested amount exceeds available balance (₹${earnings.availableBalance.toLocaleString("en-IN")}).`,
      },
      { status: 400 }
    );
  }

  const requestItem: WorkerPayoutRequest = {
    id: `pay-${crypto.randomBytes(4).toString("hex")}`,
    workerId: account.id,
    crewName: account.crewName || account.name,
    amount,
    method: profile.payoutMethod,
    destination,
    status: "Processing",
    referenceId: `HMT-PAY-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    notes: notes || "Crew settlement withdrawal via Himnts Worker Portal",
    requestedAt: new Date().toISOString(),
  };

  db.workerPayouts = [requestItem, ...(db.workerPayouts ?? [])];
  await writeAdminDb(db);

  const updatedEarnings = computeWorkerEarnings(db, {
    id: account.id,
    role: account.role,
    crewName: account.crewName,
    name: account.name,
  });

  return NextResponse.json(
    { item: requestItem, earnings: updatedEarnings },
    { status: 201 }
  );
}
