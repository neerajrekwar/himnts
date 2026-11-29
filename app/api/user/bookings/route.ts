import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { AdminBooking } from "@/lib/admin-types";
import { validateBookingSchedule } from "@/lib/booking-slots";

const USER_STANDARD_SLOTS = [
  "11 AM – 1 PM",
  "2 PM – 4 PM",
  "5 PM – 7 PM",
  "8 PM – 10 PM",
] as const;

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function isUserOwnedBooking(
  booking: AdminBooking,
  session: { accountId: string; sub: string; role: string; phone?: string }
): boolean {
  if (session.role === "admin") return true;
  if (booking.userId && booking.userId === session.accountId) return true;
  if (
    booking.customerEmail &&
    booking.customerEmail.toLowerCase() === session.sub.toLowerCase()
  ) {
    return true;
  }
  const userPhoneDigits = normalizePhoneDigits(session.phone || "");
  if (userPhoneDigits.length === 10) {
    return normalizePhoneDigits(booking.customerPhone) === userPhoneDigits;
  }
  return false;
}

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();

  // Scope strictly to the signed-in user's own bookings (admins can inspect all)
  const myBookings = db.bookings.filter((booking) =>
    isUserOwnedBooking(booking, auth.session)
  );

  const activeCoupons = db.coupons
    .filter((c) => c.isActive)
    .map((c) => ({
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderValue: c.minOrderValue,
    }));

  const activePackages = db.packages
    .filter((p) => p.status === "Active")
    .map((p) => ({
      id: p.id,
      title: p.title,
      categoryName: p.categoryName,
      price: p.price,
      duration: p.duration,
    }));

  return NextResponse.json({
    user: {
      id: auth.session.accountId,
      name: auth.session.name,
      email: auth.session.sub,
      role: auth.session.role,
      phone: auth.session.phone || "",
    },
    bookings: myBookings,
    activeCoupons,
    activePackages,
  });
}

export async function POST(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    packageId?: unknown;
    eventDate?: unknown;
    timeSlot?: unknown;
    isEmergency?: unknown;
    customTime?: unknown;
    pincode?: unknown;
    area?: unknown;
    phone?: unknown;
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

  const packageId = typeof body.packageId === "string" ? body.packageId.trim() : "";
  const eventDate = typeof body.eventDate === "string" ? body.eventDate.trim() : "";
  const timeSlot = typeof body.timeSlot === "string" ? body.timeSlot.trim() : "";
  const isEmergency = body.isEmergency === true;
  const customTime = typeof body.customTime === "string" ? body.customTime.trim() : "";
  const pincode = typeof body.pincode === "string" ? body.pincode.replace(/\D/g, "").slice(0, 6) : "";
  const area = typeof body.area === "string" ? body.area.trim().slice(0, 280) : "";
  const phone =
    typeof body.phone === "string" && body.phone.trim()
      ? body.phone.trim().slice(0, 24)
      : auth.session.phone || "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 450) : "";

  if (!packageId || !eventDate || pincode.length !== 6) {
    return NextResponse.json(
      {
        error:
          "Package, event date, and a valid 6-digit pincode are required.",
      },
      { status: 400 }
    );
  }

  const scheduleCheck = validateBookingSchedule({
    slots: USER_STANDARD_SLOTS,
    eventDate,
    selectedSlot: timeSlot,
    isEmergency,
    customEmergencyTime: customTime,
  });

  if (!scheduleCheck.ok) {
    return NextResponse.json({ error: scheduleCheck.error }, { status: 400 });
  }

  const db = await readAdminDb();
  const matchedArea = db.serviceAreas.find(
    (item) => item.isActive && item.pincodes.includes(pincode)
  );
  if (!matchedArea) {
    return NextResponse.json(
      {
        error: `Pincode ${pincode} is currently outside our active service areas. Please verify a serviceable pincode.`,
      },
      { status: 400 }
    );
  }
  const deliveryFee = Number.isFinite(matchedArea.deliveryFee)
    ? Math.max(0, matchedArea.deliveryFee)
    : 0;

  const pkg = db.packages.find(
    (p) => (p.id === packageId || p.slug === packageId) && p.status === "Active"
  );
  if (!pkg) {
    return NextResponse.json(
      { error: "Selected package is not available." },
      { status: 404 }
    );
  }

  const finalNotes = [
    `[ZONE: ${matchedArea.zoneName}${deliveryFee > 0 ? ` +₹${deliveryFee}` : ""}]`,
    scheduleCheck.emergencyFee > 0
      ? `[EMERGENCY SERVICE +₹${scheduleCheck.emergencyFee}]`
      : "",
    notes,
  ]
    .filter(Boolean)
    .join(" ");

  const now = new Date().toISOString();
  const booking: AdminBooking = {
    id: `bkg-${crypto.randomBytes(4).toString("hex")}`,
    orderId: `HMT-${Math.floor(5000 + Math.random() * 4900)}`,
    customerName: auth.session.name,
    customerPhone: phone || "+91 98100 00000",
    customerEmail: auth.session.sub,
    userId: auth.session.accountId,
    packageTitle: pkg.title,
    categoryName: pkg.categoryName,
    eventDate,
    timeSlot: scheduleCheck.effectiveSlot,
    pincode,
    area: area || `${matchedArea.zoneName} (${pincode})`,
    totalAmount: pkg.price + scheduleCheck.emergencyFee + deliveryFee,
    couponCode: "",
    paymentStatus: "Pay After Setup",
    status: "Confirmed",
    assignedStylist: "Pending Dispatch",
    notes: finalNotes,
    createdAt: now,
  };

  db.bookings = [booking, ...db.bookings];
  await writeAdminDb(db);

  return NextResponse.json({ item: booking }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  let body: { id?: unknown; action?: unknown; reason?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const action = typeof body.action === "string" ? body.action.trim() : "cancel";
  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 160) : "";

  if (!id || action !== "cancel") {
    return NextResponse.json(
      { error: "Booking id and cancel action are required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.bookings.findIndex((b) => b.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const existing = db.bookings[idx];
  if (!isUserOwnedBooking(existing, auth.session)) {
    return NextResponse.json(
      { error: "You can only cancel your own bookings." },
      { status: 403 }
    );
  }

  if (existing.status === "Completed") {
    return NextResponse.json(
      { error: "Completed bookings cannot be cancelled." },
      { status: 400 }
    );
  }

  if (existing.status === "Cancelled") {
    return NextResponse.json(
      { error: "Booking is already cancelled." },
      { status: 400 }
    );
  }

  const cancelStamp = new Date().toLocaleDateString("en-IN");
  const cancelNote = `[CANCELLED BY CUSTOMER @ ${cancelStamp}${reason ? `: ${reason}` : ""}]`;
  const updated: AdminBooking = {
    ...existing,
    status: "Cancelled",
    paymentStatus:
      existing.paidAmount && existing.paidAmount > 0
        ? "Refunded"
        : existing.paymentStatus,
    notes: existing.notes ? `${existing.notes} · ${cancelNote}` : cancelNote,
  };

  db.bookings[idx] = updated;
  await writeAdminDb(db);

  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  const id = req.nextUrl.searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json(
      { error: "Booking id is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const existing = db.bookings.find((b) => b.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (!isUserOwnedBooking(existing, auth.session)) {
    return NextResponse.json(
      { error: "You can only delete your own bookings." },
      { status: 403 }
    );
  }

  db.bookings = db.bookings.filter((b) => b.id !== id);
  await writeAdminDb(db);

  return NextResponse.json({ deletedId: id });
}
