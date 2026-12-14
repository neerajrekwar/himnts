import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import {
  readAdminDb,
  resolveWorkerProfileBySlug,
  writeAdminDb,
} from "@/lib/admin-store";
import type { AdminBooking } from "@/lib/admin-types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = await readAdminDb();
  const worker = resolveWorkerProfileBySlug(db, slug);

  if (!worker) {
    return NextResponse.json(
      { error: "Decoration professional not found." },
      { status: 404 }
    );
  }

  let body: {
    serviceId?: unknown;
    customerName?: unknown;
    customerPhone?: unknown;
    eventDate?: unknown;
    timeSlot?: unknown;
    pincode?: unknown;
    area?: unknown;
    notes?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const serviceId =
    typeof body.serviceId === "string" ? body.serviceId.trim() : "";
  const customerName =
    typeof body.customerName === "string"
      ? body.customerName.trim().slice(0, 80)
      : "";
  const customerPhone =
    typeof body.customerPhone === "string"
      ? body.customerPhone.trim().slice(0, 24)
      : "";
  const eventDate =
    typeof body.eventDate === "string" ? body.eventDate.trim().slice(0, 20) : "";
  const timeSlot =
    typeof body.timeSlot === "string" ? body.timeSlot.trim().slice(0, 40) : "";
  const pincode =
    typeof body.pincode === "string"
      ? body.pincode.replace(/\D/g, "").slice(0, 6)
      : "";
  const area =
    typeof body.area === "string" ? body.area.trim().slice(0, 120) : "";
  const notes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 400) : "";

  if (!customerName || customerName.length < 2) {
    return NextResponse.json(
      { error: "Please enter your full name." },
      { status: 400 }
    );
  }
  if (customerPhone.replace(/\D/g, "").length < 10) {
    return NextResponse.json(
      { error: "Please enter a valid 10-digit mobile number." },
      { status: 400 }
    );
  }
  if (!eventDate || !timeSlot || pincode.length !== 6) {
    return NextResponse.json(
      {
        error:
          "Event date, 2-hour arrival slot, and a 6-digit pincode are required.",
      },
      { status: 400 }
    );
  }

  const service = worker.services.find((s) => s.id === serviceId);
  if (!service) {
    return NextResponse.json(
      { error: "Selected decoration service does not belong to this worker." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const booking: AdminBooking = {
    id: `bkg-${crypto.randomBytes(4).toString("hex")}`,
    orderId: `HMT-${Math.floor(5000 + Math.random() * 4900)}`,
    customerName,
    customerPhone,
    packageTitle: service.title,
    categoryName: service.category,
    eventDate,
    timeSlot,
    pincode,
    area: area || `Delhi NCR (${pincode})`,
    totalAmount: service.price,
    couponCode: "",
    paymentStatus: "Pay After Setup",
    status: "Stylist Assigned",
    assignedStylist: worker.crewName,
    notes: notes
      ? `[DIRECT WORKER BOOKING · ${service.sku}] ${notes}`
      : `[DIRECT WORKER BOOKING · ${service.sku}]`,
    createdAt: now,
  };

  db.bookings = [booking, ...db.bookings];
  await writeAdminDb(db);

  return NextResponse.json({ booking }, { status: 201 });
}
