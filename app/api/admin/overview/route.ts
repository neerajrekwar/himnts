import { NextRequest, NextResponse } from "next/server";

import { requireAdminAuth } from "@/lib/admin-auth";
import { buildAdminOverview } from "@/lib/admin-store";

export async function GET(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const overview = await buildAdminOverview();
  return NextResponse.json(overview);
}
