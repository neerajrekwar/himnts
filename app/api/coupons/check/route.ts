import { NextRequest, NextResponse } from "next/server";

import { readAdminDb } from "@/lib/admin-store";
import { getIstDateString } from "@/lib/booking-slots";
import { evaluateAdminCoupon } from "@/lib/coupon-utils";

export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") || "").trim().toUpperCase();
  const packageId = (req.nextUrl.searchParams.get("packageId") || "").trim();
  const paymentMode = (req.nextUrl.searchParams.get("paymentMode") || "").trim().toLowerCase();
  const rawSubtotal = Number(req.nextUrl.searchParams.get("subtotal"));

  const db = await readAdminDb();
  const matchedPkg = packageId
    ? db.packages.find((p) => p.id === packageId || p.slug === packageId)
    : undefined;

  const todayIst = getIstDateString(0);
  const availableOffers = db.coupons
    .filter(
      (c) =>
        c.isActive &&
        (!c.expiresAt || c.expiresAt >= todayIst) &&
        (c.usageLimit === 0 || c.usedCount < c.usageLimit)
    )
    .map((c) => ({
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderValue: c.minOrderValue,
      applicableCategory: c.applicableCategory,
    }));

  if (!code) {
    return NextResponse.json({
      valid: false,
      message: "Enter a coupon code to verify discount.",
      availableOffers,
    });
  }

  if (paymentMode === "advance") {
    return NextResponse.json({
      valid: false,
      code,
      message:
        "Coupons apply only to Pay Full Online orders, not ₹499 Advance Lock.",
      availableOffers,
    });
  }

  const subtotal =
    Number.isFinite(rawSubtotal) && rawSubtotal > 0
      ? Math.round(rawSubtotal)
      : matchedPkg?.price ?? 0;

  if (subtotal <= 0) {
    return NextResponse.json({
      valid: false,
      code,
      message: "Unable to verify coupon without an active order subtotal.",
      availableOffers,
    });
  }

  const check = evaluateAdminCoupon({
    coupons: db.coupons,
    code,
    subtotal,
    categoryName: matchedPkg?.categoryName,
  });

  if (!check.ok) {
    return NextResponse.json({
      valid: false,
      code,
      message: check.error,
      availableOffers,
    });
  }

  return NextResponse.json({
    valid: true,
    code: check.coupon.code,
    description: check.coupon.description,
    discountType: check.coupon.discountType,
    discountValue: check.coupon.discountValue,
    discountAmount: check.discountAmount,
    finalTotal: check.finalTotal,
    message: `${check.coupon.code} APPLIED · SAVE ₹${check.discountAmount.toLocaleString("en-IN")}`,
  });
}
