import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { ContactInquiryRecord } from "@/lib/admin-types";
import { checkResetRateLimit, getClientIp } from "@/lib/password-reset";

const ALLOWED_EVENT_TYPES = new Set([
  "Birthday & Milestone",
  "Wedding / Haldi / Mehendi",
  "Anniversary & Proposal",
  "Baby Shower / Welcome Baby",
  "Corporate / Store Inauguration",
  "Custom Neon / Bespoke",
]);

export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rate = checkResetRateLimit(`contact:ip:${clientIp}`, {
      maxRequests: 6,
      windowMs: 15 * 60 * 1000,
      cooldownMs: 10 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Please wait ${rate.retryAfterSec}s before submitting another inquiry.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }

    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      eventType?: string;
      eventDate?: string;
      pincode?: string;
      message?: string;
    };

    const name = (body.name || "").trim();
    const phone = (body.phone || "").trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const email = (body.email || "").trim().toLowerCase();
    const eventType = (body.eventType || "Birthday & Milestone").trim();
    const eventDate = (body.eventDate || "").trim();
    const pincode = (body.pincode || "").replace(/\D/g, "").slice(0, 6);
    const message = (body.message || "").trim();

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: "Please enter your name (2 to 80 characters)." },
        { status: 400 }
      );
    }

    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    if (
      email &&
      (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (pincode && pincode.length !== 6) {
      return NextResponse.json(
        { error: "Pincode must be a 6-digit Delhi NCR code." },
        { status: 400 }
      );
    }

    if (message.length < 10 || message.length > 1500) {
      return NextResponse.json(
        {
          error:
            "Please share brief venue & decor details (10 to 1500 characters).",
        },
        { status: 400 }
      );
    }

    const safeEventType = ALLOWED_EVENT_TYPES.has(eventType)
      ? eventType
      : "Custom Neon / Bespoke";

    const nowIso = new Date().toISOString();
    const refId = `INQ-${crypto.randomInt(100000, 999999)}`;

    const record: ContactInquiryRecord = {
      id: refId,
      name,
      phone,
      email,
      eventType: safeEventType,
      eventDate: eventDate.slice(0, 20),
      pincode,
      message,
      createdAt: nowIso,
    };

    const db = await readAdminDb();
    const existing = Array.isArray(db.contactInquiries)
      ? db.contactInquiries
      : [];

    await writeAdminDb({
      ...db,
      contactInquiries: [record, ...existing].slice(0, 200),
    });

    return NextResponse.json(
      {
        ok: true,
        referenceId: refId,
        message:
          "Your venue inquiry has been logged with our Dwarka styling desk. Expect a call or WhatsApp response within 30 minutes (08:00–23:00 IST).",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Contact inquiry submission failed:", err);
    return NextResponse.json(
      { error: "Unable to submit inquiry right now. Please try WhatsApp dispatch." },
      { status: 500 }
    );
  }
}
