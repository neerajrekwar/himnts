import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

interface SessionPayload {
  sub: string;
  role: "admin";
  jti: string;
  iat: number;
  exp: number;
}

declare global {
  var __himntsAdminSigningKey: string | undefined;
  var __himntsRevokedSessionIds: Set<string> | undefined;
}

function getSigningKey(): string {
  const envSecret =
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalThis.__himntsAdminSigningKey) {
    globalThis.__himntsAdminSigningKey = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__himntsAdminSigningKey;
}

function getRevokedSet(): Set<string> {
  if (!globalThis.__himntsRevokedSessionIds) {
    globalThis.__himntsRevokedSessionIds = new Set<string>();
  }
  return globalThis.__himntsRevokedSessionIds;
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE?.trim());
}

export function getConfiguredAdminEmail(): string {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@himnts.in";
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return { salt, hash: derived };
}

export function verifyPasswordHash(
  password: string,
  salt: string,
  storedHash: string
): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(storedHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function verifyEnvPasscode(candidate: string): boolean {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured) return false;
  const candidateBuf = Buffer.from(candidate, "utf8");
  const expectedBuf = Buffer.from(configured, "utf8");
  if (candidateBuf.length !== expectedBuf.length) {
    // Still perform a dummy comparison to keep timing uniform
    crypto.timingSafeEqual(expectedBuf, expectedBuf);
    return false;
  }
  return crypto.timingSafeEqual(candidateBuf, expectedBuf);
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

export function createAdminSessionToken(email: string): {
  token: string;
  expiresAt: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const payload: SessionPayload = {
    sub: email.toLowerCase(),
    role: "admin",
    jti: crypto.randomUUID(),
    iat: nowSec,
    exp: expSec,
  };

  const headerPart = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadPart = toBase64Url(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const sig = toBase64Url(
    crypto.createHmac("sha256", getSigningKey()).update(data).digest()
  );

  return {
    token: `${data}.${sig}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

export function verifyAdminSessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerPart, payloadPart, sigPart] = parts;
    const data = `${headerPart}.${payloadPart}`;
    const expectedSig = toBase64Url(
      crypto.createHmac("sha256", getSigningKey()).update(data).digest()
    );

    const sigBuf = Buffer.from(sigPart, "utf8");
    const expectedBuf = Buffer.from(expectedSig, "utf8");
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    const payload = JSON.parse(fromBase64Url(payloadPart)) as SessionPayload;
    if (payload.role !== "admin" || !payload.sub || !payload.jti) return null;
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    if (getRevokedSet().has(payload.jti)) return null;

    return payload;
  } catch {
    return null;
  }
}

export function revokeAdminSessionToken(token: string): void {
  const payload = verifyAdminSessionToken(token);
  if (payload?.jti) {
    getRevokedSet().add(payload.jti);
  }
}

export function extractBearerToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function requireAdminAuth(
  req: NextRequest
):
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse } {
  const token = extractBearerToken(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in to Himnts Admin." },
        { status: 401 }
      ),
    };
  }
  const session = verifyAdminSessionToken(token);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your admin session has expired. Please sign in again." },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}

export function sanitizeSafeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
