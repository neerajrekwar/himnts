import { NextRequest, NextResponse } from "next/server";

import {
  extractBearerToken,
  isEnvPasscodeConfigured,
  verifyAdminSessionToken,
} from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";

export async function GET(req: NextRequest) {
  const envConfigured = isEnvPasscodeConfigured();
  const db = await readAdminDb();
  const needsSetup = !envConfigured && !db.credential;

  const token = extractBearerToken(req);
  const session = token ? verifyAdminSessionToken(token) : null;

  return NextResponse.json({
    needsSetup,
    envConfigured,
    suggestedEmail: session ? session.sub : "admin@himnts.in",
    authenticated: Boolean(session),
    email: session?.sub ?? null,
    expiresAt: session ? new Date(session.exp * 1000).toISOString() : null,
  });
}
