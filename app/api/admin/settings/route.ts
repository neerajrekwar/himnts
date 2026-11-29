import { NextRequest, NextResponse } from "next/server";

import { requireAdminAuth } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";

function cleanString(value: unknown, fallback: string, maxLen = 220): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

function cleanPositiveInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, Math.round(parsed)));
}

export async function GET(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  return NextResponse.json({ settings: db.settings });
}

export async function PUT(req: NextRequest) {
  const auth = requireAdminAuth(req);
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const db = await readAdminDb();
  const prev = db.settings;

  const updated = {
    brandName: cleanString(body.brandName, prev.brandName, 60) || prev.brandName,
    whatsappNumber: cleanString(body.whatsappNumber, prev.whatsappNumber, 30),
    supportPhone: cleanString(body.supportPhone, prev.supportPhone, 30),
    conciergeEmail: cleanString(body.conciergeEmail, prev.conciergeEmail, 100),
    studioAddress: cleanString(body.studioAddress, prev.studioAddress, 240),
    operatingHours: cleanString(body.operatingHours, prev.operatingHours, 120),
    announcementEnabled:
      typeof body.announcementEnabled === "boolean"
        ? body.announcementEnabled
        : prev.announcementEnabled,
    announcementText: cleanString(body.announcementText, prev.announcementText, 240),
    sameDayCutoffHours: cleanPositiveInt(
      body.sameDayCutoffHours,
      prev.sameDayCutoffHours,
      1,
      24
    ),
    freeRescheduleHours: cleanPositiveInt(
      body.freeRescheduleHours,
      prev.freeRescheduleHours,
      1,
      72
    ),
    fullRefundHours: cleanPositiveInt(
      body.fullRefundHours,
      prev.fullRefundHours,
      1,
      168
    ),
    updatedAt: new Date().toISOString(),
  };

  db.settings = updated;
  await writeAdminDb(db);

  return NextResponse.json({ settings: updated });
}
