import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { extractRoleToken, verifyRoleSessionToken } from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";
import {
  createRazorpayOrder,
  getRazorpayConfig,
  prepareRazorpayBookingQuote,
} from "@/lib/razorpay";

export async function POST(req: NextRequest) {
  const config = getRazorpayConfig();
  if (!config.configured) {
    return NextResponse.json(
      {
        error:
          "Razorpay gateway is not configured on the server yet. Please contact support or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
      },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const token = extractRoleToken(req);
  const session = token ? verifyRoleSessionToken(token) : null;

  const db = await readAdminDb();
  const prepared = prepareRazorpayBookingQuote(
    db,
    body,
    session?.sub || ""
  );
  if (!prepared.ok) {
    return NextResponse.json({ error: prepared.error }, { status: 400 });
  }

  const { quote } = prepared;
  const receipt = `hmt_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`;

  try {
    const order = await createRazorpayOrder({
      amountInPaise: quote.payableAmount * 100,
      receipt,
      notes: {
        packageTitle: quote.packageTitle.slice(0, 60),
        eventDate: quote.eventDate,
        slot: quote.effectiveSlot.slice(0, 60),
        pincode: quote.pincode,
        paymentMode: quote.paymentMode,
      },
    });

    return NextResponse.json({
      keyId: config.keyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      totalAmount: quote.totalAmount,
      payableAmount: quote.payableAmount,
      discountAmount: quote.discountAmount,
      emergencyFee: quote.emergencyFee,
      paymentMode: quote.paymentMode,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to initiate Razorpay order.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
