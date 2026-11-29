import { NextRequest, NextResponse } from "next/server";

import {
  clearRoleSessionCookie,
  extractBearerToken,
  extractRoleToken,
  revokeSessionToken,
} from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const bearerToken = extractBearerToken(req);
  const roleToken = extractRoleToken(req);

  if (bearerToken) {
    revokeSessionToken(bearerToken);
  }
  if (roleToken && roleToken !== bearerToken) {
    revokeSessionToken(roleToken);
  }

  const response = NextResponse.json({ ok: true });
  clearRoleSessionCookie(response);
  return response;
}
