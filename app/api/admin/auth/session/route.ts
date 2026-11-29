import { NextRequest, NextResponse } from "next/server";

import {
  extractBearerToken,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";

export async function GET(req: NextRequest) {
  const db = await readAdminDb();
  const hasAdmin = db.accounts.some((acc) => acc.role === "admin" && acc.isActive);
  const needsSetup = !hasAdmin;

  const token = extractBearerToken(req);
  const session = token ? verifyAdminSessionToken(token) : null;

  return NextResponse.json({
    needsSetup,
    suggestedEmail: session ? session.sub : "admin@himnts.in",
    authenticated: Boolean(session),
    email: session?.sub ?? null,
    name: session?.name ?? null,
    role: session?.role ?? null,
    expiresAt: session ? new Date(session.exp * 1000).toISOString() : null,
  });
}
