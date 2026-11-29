import { NextRequest, NextResponse } from "next/server";

import { extractBearerToken, revokeSessionToken } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  const token = extractBearerToken(req);
  if (token) {
    revokeSessionToken(token);
  }
  return NextResponse.json({ ok: true });
}
