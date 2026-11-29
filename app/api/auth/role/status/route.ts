import { NextRequest, NextResponse } from "next/server";

import {
  extractBearerToken,
  extractRoleToken,
  isValidUserRole,
  verifyRoleSessionToken,
} from "@/lib/admin-auth";
import { deriveAccountUsername } from "@/lib/user-portal";

export async function GET(req: NextRequest) {
  const roleParam = req.nextUrl.searchParams.get("role") || "any";

  const token =
    roleParam === "admin"
      ? extractBearerToken(req)
      : extractRoleToken(req);
  const session = token ? verifyRoleSessionToken(token) : null;

  const matchedSession =
    session &&
    (roleParam === "any"
      ? session.role === "user" || session.role === "worker"
      : isValidUserRole(roleParam) && session.role === roleParam)
      ? session
      : null;

  return NextResponse.json({
    role: matchedSession?.role ?? null,
    authenticated: Boolean(matchedSession),
    user: matchedSession
      ? {
          id: matchedSession.accountId,
          email: matchedSession.sub,
          username: deriveAccountUsername(
            matchedSession.name,
            matchedSession.sub,
            matchedSession.username
          ),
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
