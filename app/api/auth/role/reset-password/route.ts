import { NextRequest, NextResponse } from "next/server";

import { hashPassword } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { UserPasswordResetRecord } from "@/lib/admin-types";
import {
  checkResetRateLimit,
  getClientIp,
  maskEmailAddress,
  MAX_OTP_ATTEMPTS,
  verifyResetOtp,
  verifyResetTokenHash,
} from "@/lib/password-reset";

function isRecordActive(record: UserPasswordResetRecord, nowMs: number): boolean {
  if (record.usedAt) return false;
  if (record.attempts >= MAX_OTP_ATTEMPTS) return false;
  const expiresMs = Date.parse(record.expiresAt);
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) return false;
  return true;
}

export async function GET(req: NextRequest) {
  try {
    const token = (req.nextUrl.searchParams.get("token") || "").trim();
    if (!token || token.length < 32 || token.length > 256) {
      return NextResponse.json(
        { valid: false, error: "Invalid password reset link." },
        { status: 400 }
      );
    }

    const db = await readAdminDb();
    const nowMs = Date.now();
    const resets = Array.isArray(db.passwordResets) ? db.passwordResets : [];

    const matched = resets.find((rec) => verifyResetTokenHash(token, rec.tokenHash));
    if (!matched || !isRecordActive(matched, nowMs)) {
      return NextResponse.json(
        {
          valid: false,
          error:
            "This password reset link is invalid or has expired. Please request a new code.",
        },
        { status: 400 }
      );
    }

    const account = db.accounts.find(
      (acc) =>
        acc.id === matched.accountId && acc.role === "user" && acc.isActive
    );
    if (!account) {
      return NextResponse.json(
        {
          valid: false,
          error: "This customer account is unavailable for password reset.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      maskedEmail: maskEmailAddress(account.email),
      expiresAt: matched.expiresAt,
    });
  } catch (err) {
    console.error("Reset token check failed:", err);
    return NextResponse.json(
      { valid: false, error: "Unable to verify reset link." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      token?: string;
      email?: string;
      otp?: string;
      newPassword?: string;
    };

    const token = (body.token || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const otp = (body.otp || "").replace(/\s+/g, "").trim();
    const newPassword = body.newPassword || "";

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return NextResponse.json(
        { error: "New password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }

    const clientIp = getClientIp(req);
    const rateCheck = checkResetRateLimit(`reset:ip:${clientIp}`, {
      maxRequests: 15,
      windowMs: 15 * 60 * 1000,
      cooldownMs: 0,
    });
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many reset attempts. Please try again in ${rateCheck.retryAfterSec}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSec) },
        }
      );
    }

    const db = await readAdminDb();
    const now = new Date();
    const nowMs = now.getTime();
    const nowIso = now.toISOString();
    const resets = Array.isArray(db.passwordResets) ? [...db.passwordResets] : [];

    let matchedIndex = -1;

    if (token) {
      if (token.length < 32 || token.length > 256) {
        return NextResponse.json(
          { error: "Invalid or expired reset link. Please request a new one." },
          { status: 400 }
        );
      }
      const idx = resets.findIndex((rec) =>
        verifyResetTokenHash(token, rec.tokenHash)
      );
      if (idx === -1 || !isRecordActive(resets[idx], nowMs)) {
        return NextResponse.json(
          {
            error:
              "This password reset link is invalid or has expired. Please request a new reset email.",
          },
          { status: 400 }
        );
      }
      matchedIndex = idx;
    } else {
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json(
          { error: "Please enter a valid email address." },
          { status: 400 }
        );
      }
      if (!/^\d{6}$/.test(otp)) {
        return NextResponse.json(
          { error: "Please enter the 6-digit verification code sent to your Gmail." },
          { status: 400 }
        );
      }

      const candidateIndex = resets.findIndex(
        (rec) => rec.email.toLowerCase() === email && isRecordActive(rec, nowMs)
      );
      if (candidateIndex === -1) {
        return NextResponse.json(
          {
            error:
              "Invalid or expired verification code. Please request a new reset code.",
          },
          { status: 400 }
        );
      }

      const candidate = resets[candidateIndex];
      const otpValid = verifyResetOtp(candidate.id, email, otp, candidate.otpHash);
      if (!otpValid) {
        const nextAttempts = candidate.attempts + 1;
        resets[candidateIndex] = {
          ...candidate,
          attempts: nextAttempts,
        };
        await writeAdminDb({
          ...db,
          passwordResets: resets,
        });
        const remaining = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
        return NextResponse.json(
          {
            error:
              remaining > 0
                ? `Incorrect 6-digit verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
                : "Too many incorrect attempts. This code has been invalidated — please request a new one.",
          },
          { status: 400 }
        );
      }
      matchedIndex = candidateIndex;
    }

    const matchedRecord = resets[matchedIndex];
    const accountIndex = db.accounts.findIndex(
      (acc) =>
        acc.id === matchedRecord.accountId &&
        acc.role === "user" &&
        acc.isActive
    );

    if (accountIndex === -1) {
      return NextResponse.json(
        { error: "Customer account not found or deactivated." },
        { status: 400 }
      );
    }

    const { salt, hash } = hashPassword(newPassword);
    const updatedAccounts = [...db.accounts];
    updatedAccounts[accountIndex] = {
      ...updatedAccounts[accountIndex],
      salt,
      hash,
      updatedAt: nowIso,
    };

    // Mark all open reset challenges for this customer as used
    const updatedResets = resets.map((rec) =>
      rec.accountId === matchedRecord.accountId && !rec.usedAt
        ? { ...rec, usedAt: nowIso }
        : rec
    );

    await writeAdminDb({
      ...db,
      accounts: updatedAccounts,
      passwordResets: updatedResets,
    });

    return NextResponse.json({
      ok: true,
      message:
        "Password updated successfully. You can now sign in with your new password.",
    });
  } catch (err) {
    console.error("Reset password confirmation failed:", err);
    return NextResponse.json(
      { error: "Unable to reset password right now. Please try again." },
      { status: 500 }
    );
  }
}
