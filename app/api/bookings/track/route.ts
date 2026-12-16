import { NextRequest, NextResponse } from "next/server";

import { extractRoleToken, verifyRoleSessionToken } from "@/lib/admin-auth";
import { readAdminDb } from "@/lib/admin-store";
import { checkResetRateLimit, getClientIp } from "@/lib/password-reset";

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export async function GET(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rate = checkResetRateLimit(`track:ip:${clientIp}`, {
      maxRequests: 25,
      windowMs: 5 * 60 * 1000,
      cooldownMs: 0,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many lookup attempts. Please wait ${rate.retryAfterSec}s.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const orderId = (req.nextUrl.searchParams.get("orderId") || "")
      .trim()
      .toUpperCase();
    const phoneInput = normalizeDigits(
      req.nextUrl.searchParams.get("phone") || ""
    );

    if (!orderId || orderId.length < 4 || orderId.length > 32) {
      return NextResponse.json(
        { error: "Enter a valid booking Order ID (e.g. HMT-4821)." },
        { status: 400 }
      );
    }

    // Check if the caller is an authenticated user/admin/worker who owns or manages the order
    const token = extractRoleToken(req);
    const session = token ? verifyRoleSessionToken(token) : null;

    if (phoneInput.length < 4 && !session) {
      return NextResponse.json(
        {
          error:
            "Enter at least the last 4 digits of the booking phone number to verify ownership.",
        },
        { status: 400 }
      );
    }

    const db = await readAdminDb();
    const booking = db.bookings.find(
      (b) => b.orderId.trim().toUpperCase() === orderId
    );

    if (!booking) {
      return NextResponse.json(
        {
          error:
            "No booking matched that Order ID and phone number. Double-check your confirmation message or contact WhatsApp dispatch.",
        },
        { status: 404 }
      );
    }

    const bookingDigits = normalizeDigits(booking.customerPhone || "");
    const phoneMatches =
      phoneInput.length >= 4 &&
      bookingDigits.length >= 4 &&
      (bookingDigits.endsWith(phoneInput) ||
        phoneInput.endsWith(bookingDigits.slice(-10)));

    const sessionAuthorized =
      session &&
      (session.role === "admin" ||
        session.role === "worker" ||
        (session.role === "user" &&
          ((booking.userId && booking.userId === session.accountId) ||
            (booking.customerEmail &&
              booking.customerEmail.toLowerCase() ===
                session.sub.toLowerCase()))));

    if (!phoneMatches && !sessionAuthorized) {
      return NextResponse.json(
        {
          error:
            "No booking matched that Order ID and phone number. Double-check your confirmation message or contact WhatsApp dispatch.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      booking: {
        orderId: booking.orderId,
        packageTitle: booking.packageTitle,
        categoryName: booking.categoryName,
        eventDate: booking.eventDate,
        timeSlot: booking.timeSlot,
        area: booking.area,
        pincode: booking.pincode,
        status: booking.status,
        assignedStylist: booking.assignedStylist || "Pending Dispatch",
        paymentStatus: booking.paymentStatus,
        totalAmount: booking.totalAmount,
        paidAmount: booking.paidAmount ?? null,
        createdAt: booking.createdAt,
      },
    });
  } catch (err) {
    console.error("Order tracking lookup failed:", err);
    return NextResponse.json(
      { error: "Unable to check booking status right now." },
      { status: 500 }
    );
  }
}
