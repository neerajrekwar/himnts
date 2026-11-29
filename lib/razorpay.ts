import crypto from "node:crypto";

import {
  ARRIVAL_SLOTS,
  BOOKING_ADDONS,
  SWISS_CATALOG,
} from "@/data/himnts-catalog";
import {
  CUSTOMIZER_ADDONS,
  CUSTOMIZER_TIME_SLOTS,
} from "@/data/himnts-package-details";
import type { AdminDatabaseSchema } from "@/lib/admin-types";
import { validateBookingSchedule } from "@/lib/booking-slots";
import { evaluateAdminCoupon } from "@/lib/coupon-utils";

export const RAZORPAY_ADVANCE_RUPEES = 499;

const ALL_STANDARD_SLOTS = Array.from(
  new Set([...ARRIVAL_SLOTS, ...CUSTOMIZER_TIME_SLOTS])
);

export type RazorpayPaymentMode = "advance" | "full";

export interface BookingQuoteInput {
  packageId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pincode: string;
  area: string;
  eventDate: string;
  timeSlot: string;
  isEmergency: boolean;
  customTime?: string;
  addonIds?: string[];
  couponCode?: string;
  notes?: string;
  paymentMode?: RazorpayPaymentMode;
}

export interface PreparedBookingQuote {
  packageTitle: string;
  categoryName: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pincode: string;
  area: string;
  eventDate: string;
  effectiveSlot: string;
  basePrice: number;
  addonsTotal: number;
  emergencyFee: number;
  deliveryFee: number;
  discountAmount: number;
  appliedCouponCode: string;
  totalAmount: number;
  payableAmount: number;
  paymentMode: RazorpayPaymentMode;
  notes: string;
}

export function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
  return {
    keyId,
    keySecret,
    webhookSecret,
    configured: Boolean(keyId && keySecret),
  };
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret || !params.orderId || !params.paymentId || !params.signature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");

  const sigBuf = Buffer.from(params.signature.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string
): boolean {
  const { webhookSecret } = getRazorpayConfig();
  if (!webhookSecret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(signatureHeader.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function createRazorpayOrder(params: {
  amountInPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}> {
  const { keyId, keySecret, configured } = getRazorpayConfig();
  if (!configured) {
    throw new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env."
    );
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(params.amountInPaise),
      currency: "INR",
      receipt: params.receipt.slice(0, 40),
      notes: params.notes ?? {},
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    id?: string;
    amount?: number;
    currency?: string;
    receipt?: string;
    status?: string;
    error?: { description?: string };
  };

  if (!res.ok || !data.id) {
    throw new Error(
      data.error?.description ||
        `Razorpay order creation failed (HTTP ${res.status}).`
    );
  }

  return {
    id: data.id,
    amount: Number(data.amount ?? params.amountInPaise),
    currency: data.currency || "INR",
    receipt: data.receipt || params.receipt,
    status: data.status || "created",
  };
}

export function prepareRazorpayBookingQuote(
  db: AdminDatabaseSchema,
  rawInput: Record<string, unknown>,
  fallbackEmail = ""
): { ok: true; quote: PreparedBookingQuote } | { ok: false; error: string } {
  const packageId =
    typeof rawInput.packageId === "string" ? rawInput.packageId.trim() : "";
  const customerName =
    typeof rawInput.customerName === "string"
      ? rawInput.customerName.trim().slice(0, 80)
      : "";
  const customerPhone =
    typeof rawInput.customerPhone === "string"
      ? rawInput.customerPhone.trim().slice(0, 24)
      : "";
  const customerEmail =
    typeof rawInput.customerEmail === "string" && rawInput.customerEmail.trim()
      ? rawInput.customerEmail.trim().toLowerCase().slice(0, 120)
      : fallbackEmail.trim().toLowerCase();
  const pincode =
    typeof rawInput.pincode === "string"
      ? rawInput.pincode.replace(/\D/g, "").slice(0, 6)
      : "";
  const area =
    typeof rawInput.area === "string"
      ? rawInput.area.trim().slice(0, 280)
      : "";
  const eventDate =
    typeof rawInput.eventDate === "string" ? rawInput.eventDate.trim() : "";
  const timeSlot =
    typeof rawInput.timeSlot === "string" ? rawInput.timeSlot.trim() : "";
  const isEmergency = rawInput.isEmergency === true;
  const customTime =
    typeof rawInput.customTime === "string" ? rawInput.customTime.trim() : "";
  const notes =
    typeof rawInput.notes === "string"
      ? rawInput.notes.trim().slice(0, 450)
      : "";
  const couponCodeInput =
    typeof rawInput.couponCode === "string"
      ? rawInput.couponCode.trim().toUpperCase()
      : "";
  const paymentMode: RazorpayPaymentMode =
    rawInput.paymentMode === "full" ? "full" : "advance";

  if (customerName.length < 2) {
    return { ok: false, error: "Customer full name is required (min 2 chars)." };
  }
  const phoneDigits = customerPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return {
      ok: false,
      error: "A valid 10-digit WhatsApp / mobile number is required.",
    };
  }
  if (
    customerEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)
  ) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (pincode.length !== 6) {
    return { ok: false, error: "A valid 6-digit service pincode is required." };
  }

  const matchedArea = db.serviceAreas.find(
    (item) => item.isActive && item.pincodes.includes(pincode)
  );
  if (!matchedArea) {
    return {
      ok: false,
      error: `Pincode ${pincode} is currently outside our active service areas. Please verify a serviceable pincode.`,
    };
  }
  const deliveryFee = Number.isFinite(matchedArea.deliveryFee)
    ? Math.max(0, matchedArea.deliveryFee)
    : 0;

  if (area.length < 3) {
    return {
      ok: false,
      error: "Complete home / venue locality address is required.",
    };
  }

  const scheduleCheck = validateBookingSchedule({
    slots: ALL_STANDARD_SLOTS,
    eventDate,
    selectedSlot: timeSlot,
    isEmergency,
    customEmergencyTime: customTime,
  });
  if (!scheduleCheck.ok) {
    return { ok: false, error: scheduleCheck.error };
  }

  // Resolve package price strictly on server
  const cmsPkg = db.packages.find(
    (p) => (p.id === packageId || p.slug === packageId) && p.status === "Active"
  );
  const swissPkg = SWISS_CATALOG.find(
    (s) => s.id === packageId || s.packageSlug === packageId
  );

  if (!cmsPkg && !swissPkg) {
    return { ok: false, error: "Selected decoration package was not found." };
  }

  const packageTitle = cmsPkg?.title ?? swissPkg!.title;
  const categoryName = cmsPkg?.categoryName ?? swissPkg!.occasion;
  const basePrice = cmsPkg?.price ?? swissPkg!.price;

  // Resolve add-on prices strictly on server
  const addonIds = Array.isArray(rawInput.addonIds)
    ? Array.from(
        new Set(
          rawInput.addonIds.filter((id): id is string => typeof id === "string")
        )
      )
    : [];

  let addonsTotal = 0;
  const resolvedAddonNames: string[] = [];
  for (const id of addonIds) {
    const cmsAddon = db.addons.find((a) => a.id === id && a.isActive);
    const customizerAddon = CUSTOMIZER_ADDONS.find((a) => a.id === id);
    const modalAddon = BOOKING_ADDONS.find((a) => a.id === id);
    const matched = cmsAddon ?? customizerAddon ?? modalAddon;
    if (matched) {
      addonsTotal += matched.price;
      resolvedAddonNames.push(
        "title" in matched ? matched.title : matched.label
      );
    }
  }

  const subtotal =
    basePrice + addonsTotal + scheduleCheck.emergencyFee + deliveryFee;

  // Apply coupon if valid (strictly allowed on full online payments only)
  let discountAmount = 0;
  let appliedCouponCode = "";
  if (couponCodeInput) {
    if (paymentMode !== "full") {
      return {
        ok: false,
        error:
          "Coupons can only be applied when paying full amount online (not on ₹499 advance lock).",
      };
    }
    const couponCheck = evaluateAdminCoupon({
      coupons: db.coupons,
      code: couponCodeInput,
      subtotal,
      categoryName,
    });
    if (!couponCheck.ok) {
      return { ok: false, error: couponCheck.error };
    }
    discountAmount = couponCheck.discountAmount;
    appliedCouponCode = couponCheck.coupon.code;
  }

  const totalAmount = Math.max(1, subtotal - discountAmount);
  const payableAmount =
    paymentMode === "advance"
      ? Math.min(RAZORPAY_ADVANCE_RUPEES, totalAmount)
      : totalAmount;

  const noteParts = [
    `[ZONE: ${matchedArea.zoneName}${deliveryFee > 0 ? ` +₹${deliveryFee}` : ""}]`,
    scheduleCheck.emergencyFee > 0
      ? `[EMERGENCY SERVICE +₹${scheduleCheck.emergencyFee}]`
      : "",
    resolvedAddonNames.length > 0
      ? `[ADD-ONS: ${resolvedAddonNames.join(", ")}]`
      : "",
    notes,
  ].filter(Boolean);

  return {
    ok: true,
    quote: {
      packageTitle,
      categoryName,
      customerName,
      customerPhone,
      customerEmail,
      pincode,
      area,
      eventDate,
      effectiveSlot: scheduleCheck.effectiveSlot,
      basePrice,
      addonsTotal,
      emergencyFee: scheduleCheck.emergencyFee,
      deliveryFee,
      discountAmount,
      appliedCouponCode,
      totalAmount,
      payableAmount,
      paymentMode,
      notes: noteParts.join(" "),
    },
  };
}
