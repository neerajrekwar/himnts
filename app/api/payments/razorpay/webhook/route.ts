import { NextRequest, NextResponse } from "next/server";

import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("x-razorpay-signature") || "";
  const rawBody = await req.text();

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature." },
      { status: 401 }
    );
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
        };
      };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook JSON." },
      { status: 400 }
    );
  }

  const paymentEntity = event.payload?.payment?.entity;
  const orderId = paymentEntity?.order_id;
  const paymentId = paymentEntity?.id;

  if (!orderId && !paymentId) {
    return NextResponse.json({ received: true });
  }

  const db = await readAdminDb();
  let updated = false;

  db.bookings = db.bookings.map((booking) => {
    const matched =
      (orderId && booking.razorpayOrderId === orderId) ||
      (paymentId && booking.razorpayPaymentId === paymentId);
    if (!matched) return booking;

    if (event.event === "payment.captured") {
      const capturedRupees =
        typeof paymentEntity?.amount === "number"
          ? Math.round(paymentEntity.amount / 100)
          : booking.paidAmount ?? 0;
      updated = true;
      return {
        ...booking,
        razorpayPaymentId: paymentId ?? booking.razorpayPaymentId,
        razorpaySignatureVerified: true,
        paidAmount: capturedRupees,
        paymentStatus:
          capturedRupees >= booking.totalAmount ? "Paid" : booking.paymentStatus,
      };
    }

    if (event.event === "refund.processed") {
      updated = true;
      return {
        ...booking,
        paymentStatus: "Refunded",
      };
    }

    return booking;
  });

  if (updated) {
    await writeAdminDb(db);
  }

  return NextResponse.json({ received: true, updated });
}
