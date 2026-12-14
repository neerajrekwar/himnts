import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import {
  getWorkerCrewBookings,
  getWorkerSupportTickets,
  readAdminDb,
  writeAdminDb,
} from "@/lib/admin-store";
import type {
  WorkerSupportCategory,
  WorkerSupportTicket,
} from "@/lib/admin-types";

const VALID_CATEGORIES = new Set<WorkerSupportCategory>([
  "PROP_SHORTAGE",
  "VENUE_DELAY",
  "PAYOUT_QUERY",
  "SAFETY_INCIDENT",
  "APP_ISSUE",
]);

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const tickets = getWorkerSupportTickets(db, {
    id: auth.session.accountId,
    role: auth.session.role,
  });
  const bookings = getWorkerCrewBookings(db, {
    role: auth.session.role,
    crewName: auth.session.crewName,
    name: auth.session.name,
  }).map((b) => ({
    orderId: b.orderId,
    packageTitle: b.packageTitle,
    eventDate: b.eventDate,
    status: b.status,
  }));

  return NextResponse.json({
    tickets,
    recentOrders: bookings.slice(0, 12),
    opsHotline: db.settings.supportPhone,
    opsWhatsapp: db.settings.whatsappNumber,
    studioAddress: db.settings.studioAddress,
  });
}

export async function POST(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    category?: unknown;
    priority?: unknown;
    orderId?: unknown;
    subject?: unknown;
    message?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const category = String(body.category || "").toUpperCase() as WorkerSupportCategory;
  if (!VALID_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: "Select a valid incident category." },
      { status: 400 }
    );
  }

  const priority: "Standard" | "Urgent" =
    body.priority === "Urgent" ? "Urgent" : "Standard";
  const orderId =
    typeof body.orderId === "string" ? body.orderId.trim().slice(0, 32) : "";
  const subject =
    typeof body.subject === "string" ? body.subject.trim().slice(0, 120) : "";
  const message =
    typeof body.message === "string" ? body.message.trim().slice(0, 600) : "";

  if (subject.length < 4) {
    return NextResponse.json(
      { error: "Subject must be at least 4 characters." },
      { status: 400 }
    );
  }
  if (message.length < 10) {
    return NextResponse.json(
      { error: "Please provide at least 10 characters of field detail." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const now = new Date().toISOString();
  const ticket: WorkerSupportTicket = {
    id: `tkt-${crypto.randomBytes(4).toString("hex")}`,
    workerId: auth.session.accountId,
    crewName: auth.session.crewName || auth.session.name,
    workerEmail: auth.session.sub,
    orderId,
    category,
    priority,
    subject,
    message,
    status: "Open",
    createdAt: now,
    updatedAt: now,
  };

  db.workerSupportTickets = [ticket, ...(db.workerSupportTickets ?? [])];
  await writeAdminDb(db);

  return NextResponse.json({ item: ticket }, { status: 201 });
}
