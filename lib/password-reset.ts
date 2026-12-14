import crypto from "node:crypto";
import type { NextRequest } from "next/server";

export const RESET_TTL_MINUTES = 15;
export const MAX_OTP_ATTEMPTS = 5;
const FORGOT_WINDOW_MS = 15 * 60 * 1000;
const FORGOT_MAX_REQUESTS = 5;
const FORGOT_COOLDOWN_MS = 30 * 1000;

interface RateLimitEntry {
  timestamps: number[];
}

declare global {
  var __himntsPasswordResetRateMap: Map<string, RateLimitEntry> | undefined;
}

function getRateMap(): Map<string, RateLimitEntry> {
  if (!globalThis.__himntsPasswordResetRateMap) {
    globalThis.__himntsPasswordResetRateMap = new Map<string, RateLimitEntry>();
  }
  return globalThis.__himntsPasswordResetRateMap;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "unknown";
}

export function checkResetRateLimit(
  bucket: string,
  options?: { maxRequests?: number; windowMs?: number; cooldownMs?: number }
): { allowed: boolean; retryAfterSec: number } {
  const maxRequests = options?.maxRequests ?? FORGOT_MAX_REQUESTS;
  const windowMs = options?.windowMs ?? FORGOT_WINDOW_MS;
  const cooldownMs = options?.cooldownMs ?? FORGOT_COOLDOWN_MS;

  const map = getRateMap();
  const now = Date.now();
  const entry = map.get(bucket) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => now - ts < windowMs);

  if (recent.length > 0 && cooldownMs > 0) {
    const elapsedSinceLast = now - recent[recent.length - 1];
    if (elapsedSinceLast < cooldownMs) {
      map.set(bucket, { timestamps: recent });
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((cooldownMs - elapsedSinceLast) / 1000)),
      };
    }
  }

  if (recent.length >= maxRequests) {
    const oldest = recent[0];
    map.set(bucket, { timestamps: recent });
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
    };
  }

  recent.push(now);
  map.set(bucket, { timestamps: recent });
  return { allowed: true, retryAfterSec: 0 };
}

export function hashResetOtp(
  recordId: string,
  email: string,
  otpCode: string
): string {
  const normalizedEmail = email.trim().toLowerCase();
  const salt = `${recordId}:${normalizedEmail}`;
  return crypto.scryptSync(otpCode.trim(), salt, 32).toString("hex");
}

export function verifyResetOtp(
  recordId: string,
  email: string,
  otpCode: string,
  storedHash: string
): boolean {
  try {
    const derived = Buffer.from(hashResetOtp(recordId, email, otpCode), "hex");
    const expected = Buffer.from(storedHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashResetToken(rawToken: string): string {
  return crypto
    .createHash("sha256")
    .update(`himnts-reset-token:${rawToken.trim()}`)
    .digest("hex");
}

export function verifyResetTokenHash(
  rawToken: string,
  storedHash: string
): boolean {
  try {
    const derived = Buffer.from(hashResetToken(rawToken), "hex");
    const expected = Buffer.from(storedHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) {
    return `${local[0] ?? "*"}***@${domain}`;
  }
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, local.length - 2))}@${domain}`;
}

export function resolvePublicAppOrigin(req: NextRequest): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Fall through to request headers
    }
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  if (forwardedHost && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(forwardedHost)) {
    const proto = forwardedProto === "http" ? "http" : "https";
    return `${proto}://${forwardedHost}`;
  }

  return req.nextUrl.origin;
}
