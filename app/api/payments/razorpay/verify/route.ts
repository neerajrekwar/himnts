import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { extractRoleToken, verifyRoleSessionToken } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { AdminBooking } from "@/lib/admin-types";
import {
  prepareRazorpayBookingQuote,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  let body: {
    razorpay_order_id?: unknown;
    razorpay_payment_id?: unknown;
    razorpay_signature?: unknown;
    bookingPayload?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const orderId =
    typeof body.razorpay_order_id === "string"
      ? body.razorpay_order_id.trim()
      : "";
  const paymentId =
    typeof body.razorpay_payment_id === "string"
      ? body.razorpay_payment_id.trim()
      : "";
  const signature =
    typeof body.razorpay_signature === "string"
      ? body.razorpay_signature.trim()
      : "";

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json(
      { error: "Missing Razorpay payment verification fields." },
      { status: 400 }
    );
  }

  const signatureValid = verifyRazorpayPaymentSignature({
    orderId,
    paymentId,
    signature,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Razorpay payment signature verification failed." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const existing = db.bookings.find(
    (b) => b.razorpayPaymentId === paymentId || b.razorpayOrderId === orderId
  );
  if (existing) {
    return NextResponse.json({ ok: true, booking: existing });
  }

  const payload =
    body.bookingPayload && typeof body.bookingPayload === "object"
      ? (body.bookingPayload as Record<string, unknown>)
      : {};

  const token = extractRoleToken(req);
  const session = token ? verifyRoleSessionToken(token) : null;

  const prepared = prepareRazorpayBookingQuote(
    db,
    payload,
    session?.sub || ""
  );
  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const { quote } = prepared;
  const now = new Date().toISOString();

  if (quote.appliedCouponCode) {
    db.coupons = db.coupons.map((c) =>
      c.code === quote.appliedCouponCode
        ? { ...c, usedCount: c.usedCount + 1, updatedAt: now }
        : c
    );
  }

  const booking: AdminBooking = {
    id: `bkg-${crypto.randomBytes(4).toString("hex")}`,
    orderId: `HMT-${Math.floor(5000 + Math.random() * 4900)}`,
    customerName: quote.customerName,
    customerPhone: quote.customerPhone,
    ...(quote.customerEmail ? { customerEmail: quote.customerEmail } : {}),
    ...(session?.accountId ? { userId: session.accountId } : {}),
    packageTitle: quote.packageTitle,
    categoryName: quote.categoryName,
    eventDate: quote.eventDate,
    timeSlot: quote.effectiveSlot,
    pincode: quote.pincode,
    area: quote.area,
    totalAmount: quote.totalAmount,
    couponCode: quote.appliedCouponCode,
    paymentStatus: quote.paymentMode === "full" ? "Paid" : "Pay After Setup",
    paymentMode:
      quote.paymentMode === "full" ? "razorpay_full" : "razorpay_advance",
    paidAmount: quote.payableAmount,
    razorpayOrderId: orderId,
    razorpayPaymentId: paymentId,
    razorpaySignatureVerified: true,
    status: "Confirmed",
    assignedStylist: "Pending Dispatch",
    notes: [
      `[RAZORPAY ${quote.paymentMode === "full" ? "FULL" : "ADVANCE"} PAID ₹${quote.payableAmount} · ${paymentId}]`,
      quote.notes,
    ]
      .filter(Boolean)
      .join(" "),
    createdAt: now,
  };

  db.bookings = [booking, ...db.bookings];
  await writeAdminDb(db);

  return NextResponse.json({ ok: true, booking }, { status: 201 });
}
