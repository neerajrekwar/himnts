import { NextRequest, NextResponse } from "next/server";

import {
  extractBearerToken,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const token = extractBearerToken(req);
  const session = token ? verifyAdminSessionToken(token) : null;

  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.sub ?? null,
    name: session?.name ?? null,
    role: session?.role ?? null,
    expiresAt: session ? new Date(session.exp * 1000).toISOString() : null,
  });
}
