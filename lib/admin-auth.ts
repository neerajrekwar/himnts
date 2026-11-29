import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import type {
  PublicRoleAccount,
  RoleAccount,
  UserRole,
} from "@/lib/admin-types";
import { deriveAccountUsername } from "@/lib/user-portal";

const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
export const ROLE_SESSION_COOKIE = "himnts_role_session";
const VALID_ROLES: UserRole[] = ["admin", "user", "worker"];

export interface RoleSessionPayload {
  sub: string;
  accountId: string;
  username: string;
  name: string;
  role: UserRole;
  crewName?: string;
  phone?: string;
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

export function isValidUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && VALID_ROLES.includes(value as UserRole);
}

export function ensureUniqueUsername(
  accounts: RoleAccount[],
  baseInput: string,
  excludeAccountId?: string
): string {
  const base = deriveAccountUsername(baseInput, baseInput, baseInput);
  const taken = new Set(
    accounts
      .filter((a) => a.id !== excludeAccountId)
      .map((a) =>
        deriveAccountUsername(a.name, a.email, a.username).toLowerCase()
      )
  );
  if (!taken.has(base)) return base;
  let suffix = 2;
  while (taken.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function toPublicAccount(account: RoleAccount): PublicRoleAccount {
  return {
    id: account.id,
    email: account.email,
    username: deriveAccountUsername(
      account.name,
      account.email,
      account.username
    ),
    name: account.name,
    role: account.role,
    phone: account.phone,
    crewName: account.crewName,
    isActive: account.isActive,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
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

export function createRoleSessionToken(account: {
  id: string;
  email: string;
  username?: string;
  name: string;
  role: UserRole;
  crewName?: string;
  phone?: string;
}): {
  token: string;
  expiresAt: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const payload: RoleSessionPayload = {
    sub: account.email.toLowerCase(),
    accountId: account.id,
    username: deriveAccountUsername(
      account.name,
      account.email,
      account.username
    ),
    name: account.name,
    role: account.role,
    ...(account.crewName ? { crewName: account.crewName } : {}),
    ...(account.phone ? { phone: account.phone } : {}),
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

export function verifyRoleSessionToken(
  token: string
): RoleSessionPayload | null {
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

    const payload = JSON.parse(
      fromBase64Url(payloadPart)
    ) as RoleSessionPayload;
    if (
      !isValidUserRole(payload.role) ||
      !payload.sub ||
      !payload.jti ||
      !payload.accountId
    ) {
      return null;
    }
    if (
      typeof payload.exp !== "number" ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    if (getRevokedSet().has(payload.jti)) return null;

    return payload;
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string): void {
  const payload = verifyRoleSessionToken(token);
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

export function extractRoleToken(req: NextRequest): string | null {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;
  const cookieToken = req.cookies.get(ROLE_SESSION_COOKIE)?.value?.trim();
  return cookieToken && cookieToken.length > 0 ? cookieToken : null;
}

export function attachRoleSessionCookie(
  res: NextResponse,
  token: string
): void {
  res.cookies.set(ROLE_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearRoleSessionCookie(res: NextResponse): void {
  res.cookies.set(ROLE_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function requireRoleAuth(
  req: NextRequest,
  allowedRoles: UserRole[],
  options?: { bearerOnly?: boolean }
):
  | { ok: true; session: RoleSessionPayload }
  | { ok: false; response: NextResponse } {
  const token = options?.bearerOnly
    ? extractBearerToken(req)
    : extractRoleToken(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required. Please sign in to continue." },
        { status: 401 }
      ),
    };
  }
  const session = verifyRoleSessionToken(token);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Your session has expired. Please sign in again." },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Access denied. This endpoint requires role: ${allowedRoles.join(" or ")}.`,
        },
        { status: 403 }
      ),
    };
  }
  return { ok: true, session };
}

// Strict admin compatibility helpers used by existing /api/admin/** routes
export function createAdminSessionToken(
  email: string,
  accountId = "acc-admin-primary",
  name = "Himnts Admin"
) {
  return createRoleSessionToken({
    id: accountId,
    email,
    name,
    role: "admin",
  });
}

export function verifyAdminSessionToken(
  token: string
): RoleSessionPayload | null {
  const session = verifyRoleSessionToken(token);
  if (!session || session.role !== "admin") return null;
  return session;
}

export function revokeAdminSessionToken(token: string): void {
  revokeSessionToken(token);
}

export function requireAdminAuth(
  req: NextRequest
):
  | { ok: true; session: RoleSessionPayload }
  | { ok: false; response: NextResponse } {
  return requireRoleAuth(req, ["admin"], { bearerOnly: true });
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
