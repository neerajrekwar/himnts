import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { AdminBooking } from "@/lib/admin-types";

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["user", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const userEmail = auth.session.sub.toLowerCase();
  const userPhoneDigits = normalizePhoneDigits(auth.session.phone || "");

  // Scope strictly to the signed-in user's own bookings (admins can inspect all)
  const myBookings = db.bookings.filter((booking) => {
    if (auth.session.role === "admin") return true;
    if (booking.userId && booking.userId === auth.session.accountId) return true;
    if (
      booking.customerEmail &&
      booking.customerEmail.toLowerCase() === userEmail
    ) {
      return true;
    }
    if (userPhoneDigits.length === 10) {
      return normalizePhoneDigits(booking.customerPhone) === userPhoneDigits;
    }
    return false;
  });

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
  const pincode = typeof body.pincode === "string" ? body.pincode.replace(/\D/g, "").slice(0, 6) : "";
  const area = typeof body.area === "string" ? body.area.trim().slice(0, 120) : "";
  const phone =
    typeof body.phone === "string" && body.phone.trim()
      ? body.phone.trim().slice(0, 24)
      : auth.session.phone || "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 400) : "";

  if (!packageId || !eventDate || !timeSlot || pincode.length !== 6) {
    return NextResponse.json(
      {
        error:
          "Package, event date, time slot, and a valid 6-digit pincode are required.",
      },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const pkg = db.packages.find(
    (p) => (p.id === packageId || p.slug === packageId) && p.status === "Active"
  );
  if (!pkg) {
    return NextResponse.json(
      { error: "Selected package is not available." },
      { status: 404 }
    );
  }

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
    timeSlot,
    pincode,
    area: area || `Delhi NCR (${pincode})`,
    totalAmount: pkg.price,
    couponCode: "",
    paymentStatus: "Pay After Setup",
    status: "Confirmed",
    assignedStylist: "Pending Dispatch",
    notes,
    createdAt: now,
  };

  db.bookings = [booking, ...db.bookings];
  await writeAdminDb(db);

  return NextResponse.json({ item: booking }, { status: 201 });
}
