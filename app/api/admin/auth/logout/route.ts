import { NextRequest, NextResponse } from "next/server";

import { extractBearerToken, revokeAdminSessionToken } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const token = extractBearerToken(req);
  if (token) {
    revokeAdminSessionToken(token);
  }
  return NextResponse.json({ ok: true });
}
