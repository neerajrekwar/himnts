import { NextRequest, NextResponse } from "next/server";

import {
  extractBearerToken,
  isValidUserRole,
  verifyRoleSessionToken,
} from "@/lib/admin-auth";
import type { UserRole } from "@/lib/admin-types";

export async function GET(req: NextRequest) {
  const roleParam = req.nextUrl.searchParams.get("role") || "user";
  const role: UserRole = isValidUserRole(roleParam) ? roleParam : "user";

  const token = extractBearerToken(req);
  const session = token ? verifyRoleSessionToken(token) : null;
  const matchedSession = session && session.role === role ? session : null;

  return NextResponse.json({
    role,
    authenticated: Boolean(matchedSession),
    user: matchedSession
      ? {
          id: matchedSession.accountId,
          email: matchedSession.sub,
          name: matchedSession.name,
          role: matchedSession.role,
          crewName: matchedSession.crewName || "",
          phone: matchedSession.phone || "",
        }
      : null,
    expiresAt: matchedSession
      ? new Date(matchedSession.exp * 1000).toISOString()
      : null,
  });
}
