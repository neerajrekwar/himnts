import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { UserPasswordResetRecord } from "@/lib/admin-types";
import {
  isGmailSmtpConfigured,
  sendUserPasswordResetEmail,
} from "@/lib/mailer";
import {
  checkResetRateLimit,
  getClientIp,
  hashResetOtp,
  hashResetToken,
  RESET_TTL_MINUTES,
  resolvePublicAppOrigin,
} from "@/lib/password-reset";

const GENERIC_SUCCESS_MESSAGE =
  "If a customer account matches that email, a 6-digit verification code and reset link have been sent via Gmail.";

export async function GET() {
  return NextResponse.json({
    smtpConfigured: isGmailSmtpConfigured(),
    provider: "Gmail SMTP",
    expiresMinutes: RESET_TTL_MINUTES,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();

    if (
      !email ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!isGmailSmtpConfigured()) {
      return NextResponse.json(
        {
          error:
            "Gmail SMTP is not configured on the server yet. Add SMTP_USER and SMTP_PASS (Google App Password) in environment secrets to enable password reset emails.",
          code: "SMTP_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const clientIp = getClientIp(req);
    const ipLimit = checkResetRateLimit(`forgot:ip:${clientIp}`, {
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
      cooldownMs: 0,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error: `Too many password reset requests. Please try again in ${ipLimit.retryAfterSec}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSec) },
        }
      );
    }

    const emailLimit = checkResetRateLimit(`forgot:email:${email}`, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
      cooldownMs: 30 * 1000,
    });
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          error: `Please wait ${emailLimit.retryAfterSec}s before requesting another reset code.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(emailLimit.retryAfterSec) },
        }
      );
    }

    const db = await readAdminDb();
    // Strictly scoped to active customer ("user") accounts only
    const account = db.accounts.find(
      (acc) =>
        acc.role === "user" &&
        acc.isActive &&
        acc.email.toLowerCase() === email
    );

    if (!account) {
      return NextResponse.json({
        ok: true,
        message: GENERIC_SUCCESS_MESSAGE,
        expiresMinutes: RESET_TTL_MINUTES,
      });
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const expiresIso = new Date(
      now.getTime() + RESET_TTL_MINUTES * 60 * 1000
    ).toISOString();

    const recordId = `pr-${crypto.randomUUID()}`;
    const otpCode = String(crypto.randomInt(100000, 1000000));
    const rawToken = crypto.randomBytes(32).toString("hex");

    const newRecord: UserPasswordResetRecord = {
      id: recordId,
      accountId: account.id,
      email,
      otpHash: hashResetOtp(recordId, email, otpCode),
      tokenHash: hashResetToken(rawToken),
      attempts: 0,
      expiresAt: expiresIso,
      createdAt: nowIso,
    };

    const existingResets = Array.isArray(db.passwordResets)
      ? db.passwordResets
      : [];

    // Invalidate any prior unused reset tokens for this customer
    const updatedResets: UserPasswordResetRecord[] = existingResets.map((rec) =>
      rec.accountId === account.id && !rec.usedAt
        ? { ...rec, usedAt: nowIso }
        : rec
    );
    updatedResets.unshift(newRecord);

    await writeAdminDb({
      ...db,
      passwordResets: updatedResets,
    });

    const origin = resolvePublicAppOrigin(req);
    const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;

    try {
      await sendUserPasswordResetEmail({
        to: account.email,
        name: account.name,
        otpCode,
        resetUrl,
        expiresMinutes: RESET_TTL_MINUTES,
      });
    } catch (mailErr) {
      console.error("Gmail SMTP password reset send failed:", mailErr);
      // Roll back the created reset record so no dead token remains active
      const freshDb = await readAdminDb();
      await writeAdminDb({
        ...freshDb,
        passwordResets: (freshDb.passwordResets || []).filter(
          (rec) => rec.id !== recordId
        ),
      });
      return NextResponse.json(
        {
          error:
            "Unable to send reset email via Gmail SMTP. Please verify your Gmail SMTP credentials (App Password) and try again.",
          code: "SMTP_DELIVERY_FAILED",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: GENERIC_SUCCESS_MESSAGE,
      expiresMinutes: RESET_TTL_MINUTES,
    });
  } catch (err) {
    console.error("Forgot password request failed:", err);
    return NextResponse.json(
      { error: "Unable to process password reset request right now." },
      { status: 500 }
    );
  }
}
