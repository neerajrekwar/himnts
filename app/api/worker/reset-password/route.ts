import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import {
  attachRoleSessionCookie,
  createRoleSessionToken,
  extractRoleToken,
  hashPassword,
  requireRoleAuth,
  revokeSessionToken,
  verifyPasswordHash,
} from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";

const RESET_TOKEN_TTL_SEC = 15 * 60; // 15 minutes

declare global {
  var __himntsWorkerResetSecret: string | undefined;
  var __himntsConsumedResetNonces: Set<string> | undefined;
}

function getResetSigningKey(): string {
  const envKey =
    process.env.AUTH_SECRET?.trim() || process.env.ADMIN_SESSION_SECRET?.trim();
  if (envKey && envKey.length >= 16) return `${envKey}:worker-reset`;
  if (!globalThis.__himntsWorkerResetSecret) {
    globalThis.__himntsWorkerResetSecret = crypto
      .randomBytes(32)
      .toString("hex");
  }
  return globalThis.__himntsWorkerResetSecret;
}

function getConsumedNonces(): Set<string> {
  if (!globalThis.__himntsConsumedResetNonces) {
    globalThis.__himntsConsumedResetNonces = new Set<string>();
  }
  return globalThis.__himntsConsumedResetNonces;
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function fromBase64Url(input: string): string {
  const padded = input
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(input.length / 4) * 4, "=");
  return Buffer.from(padded, "base64").toString("utf8");
}

interface ResetTokenPayload {
  accountId: string;
  email: string;
  hashFp: string;
  nonce: string;
  exp: number;
}

function createWorkerResetToken(account: {
  id: string;
  email: string;
  hash: string;
}): { resetToken: string; expiresAt: string } {
  const exp = Math.floor(Date.now() / 1000) + RESET_TOKEN_TTL_SEC;
  const payload: ResetTokenPayload = {
    accountId: account.id,
    email: account.email.toLowerCase(),
    hashFp: account.hash.slice(0, 12),
    nonce: crypto.randomBytes(12).toString("hex"),
    exp,
  };
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = toBase64Url(
    crypto
      .createHmac("sha256", getResetSigningKey())
      .update(encoded)
      .digest()
  );
  return {
    resetToken: `WKS-${encoded}.${sig}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  };
}

function verifyWorkerResetToken(rawToken: string): ResetTokenPayload | null {
  try {
    const trimmed = rawToken.trim();
    if (!trimmed.startsWith("WKS-")) return null;
    const body = trimmed.slice(4);
    const parts = body.split(".");
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = toBase64Url(
      crypto
        .createHmac("sha256", getResetSigningKey())
        .update(encoded)
        .digest()
    );
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      return null;
    }
    const payload = JSON.parse(fromBase64Url(encoded)) as ResetTokenPayload;
    if (
      !payload.accountId ||
      !payload.email ||
      !payload.nonce ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (getConsumedNonces().has(payload.nonce)) return null;
    return payload;
  } catch {
    return null;
  }
}

function lastTenDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export async function POST(req: NextRequest) {
  let body: {
    action?: unknown;
    currentPassword?: unknown;
    newPassword?: unknown;
    email?: unknown;
    phone?: unknown;
    resetToken?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const action = typeof body.action === "string" ? body.action.trim() : "";

  // 1. Authenticated password change (inside /wks/reset-password)
  if (action === "change") {
    const auth = requireRoleAuth(req, ["worker", "admin"]);
    if (!auth.ok) return auth.response;

    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!currentPassword) {
      return NextResponse.json(
        { error: "Current password is required." },
        { status: 400 }
      );
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "New password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }
    if (newPassword === currentPassword) {
      return NextResponse.json(
        { error: "New password must be different from your current password." },
        { status: 400 }
      );
    }

    const db = await readAdminDb();
    const idx = db.accounts.findIndex((a) => a.id === auth.session.accountId);
    if (idx === -1) {
      return NextResponse.json(
        { error: "Worker account not found." },
        { status: 404 }
      );
    }

    const account = db.accounts[idx];
    if (!verifyPasswordHash(currentPassword, account.salt, account.hash)) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    const { salt, hash } = hashPassword(newPassword);
    const updated = {
      ...account,
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    db.accounts[idx] = updated;
    await writeAdminDb(db);

    const oldToken = extractRoleToken(req);
    if (oldToken) revokeSessionToken(oldToken);

    const nextSession = createRoleSessionToken({
      id: updated.id,
      email: updated.email,
      username: updated.username,
      name: updated.name,
      role: updated.role,
      crewName: updated.crewName,
      phone: updated.phone,
    });

    const response = NextResponse.json({
      ok: true,
      message: "Worker password updated and session rotated.",
      token: nextSession.token,
      expiresAt: nextSession.expiresAt,
    });

    if (updated.role !== "admin") {
      attachRoleSessionCookie(response, nextSession.token);
    }

    return response;
  }

  // 2. Unauthenticated recovery Step 1: verify registered worker email + phone
  if (action === "request") {
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phoneInput =
      typeof body.phone === "string" ? lastTenDigits(body.phone) : "";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Enter a valid worker email address." },
        { status: 400 }
      );
    }
    if (phoneInput.length !== 10) {
      return NextResponse.json(
        { error: "Enter your registered 10-digit crew mobile number." },
        { status: 400 }
      );
    }

    const db = await readAdminDb();
    const worker = db.accounts.find(
      (a) =>
        a.role === "worker" &&
        a.isActive &&
        a.email.toLowerCase() === email
    );

    const storedLast10 = worker ? lastTenDigits(worker.phone || "") : "";
    const matches =
      Boolean(worker) &&
      storedLast10.length === 10 &&
      crypto.timingSafeEqual(
        Buffer.from(phoneInput, "utf8"),
        Buffer.from(storedLast10, "utf8")
      );

    if (!matches || !worker) {
      return NextResponse.json(
        {
          error:
            "Worker email and registered mobile number did not match an active field crew account.",
        },
        { status: 400 }
      );
    }

    const { resetToken, expiresAt } = createWorkerResetToken(worker);
    return NextResponse.json({
      ok: true,
      resetToken,
      expiresAt,
      crewName: worker.crewName || worker.name,
      message:
        "Identity verified. Use this single-use 15-minute reset key to set a new password.",
    });
  }

  // 3. Unauthenticated recovery Step 2: confirm single-use signed token + set new password
  if (action === "confirm") {
    const rawToken =
      typeof body.resetToken === "string" ? body.resetToken.trim() : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (!rawToken) {
      return NextResponse.json(
        { error: "Verification reset key is required." },
        { status: 400 }
      );
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      return NextResponse.json(
        { error: "New password must be between 8 and 128 characters." },
        { status: 400 }
      );
    }

    const payload = verifyWorkerResetToken(rawToken);
    if (!payload) {
      return NextResponse.json(
        { error: "Reset key is invalid, expired, or has already been used." },
        { status: 400 }
      );
    }

    const db = await readAdminDb();
    const idx = db.accounts.findIndex(
      (a) =>
        a.id === payload.accountId &&
        a.role === "worker" &&
        a.isActive &&
        a.email.toLowerCase() === payload.email
    );
    if (idx === -1) {
      return NextResponse.json(
        { error: "Worker account not found or inactive." },
        { status: 404 }
      );
    }

    const worker = db.accounts[idx];
    if (worker.hash.slice(0, 12) !== payload.hashFp) {
      return NextResponse.json(
        { error: "Reset key is no longer valid because the password changed." },
        { status: 400 }
      );
    }

    const { salt, hash } = hashPassword(newPassword);
    db.accounts[idx] = {
      ...worker,
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    await writeAdminDb(db);
    getConsumedNonces().add(payload.nonce);

    return NextResponse.json({
      ok: true,
      message: "Password reset successfully. Sign in at /wks/login.",
    });
  }

  return NextResponse.json(
    { error: "Unsupported action. Use change, request, or confirm." },
    { status: 400 }
  );
}
