import type { AdminCoupon } from "@/lib/admin-types";
import { getIstDateString } from "@/lib/booking-slots";

export type CouponEvaluationResult =
  | {
      ok: true;
      coupon: AdminCoupon;
      discountAmount: number;
      finalTotal: number;
    }
  | {
      ok: false;
      error: string;
    };

export function evaluateAdminCoupon(params: {
  coupons: AdminCoupon[];
  code: string;
  subtotal: number;
  categoryName?: string;
}): CouponEvaluationResult {
  const normalized = params.code.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, error: "Please enter a coupon code first." };
  }

  const coupon = params.coupons.find(
    (c) => c.code.toUpperCase() === normalized && c.isActive
  );
  if (!coupon) {
    return {
      ok: false,
      error: `Coupon "${normalized}" is invalid or inactive.`,
    };
  }

  const todayIst = getIstDateString(0);
  if (coupon.expiresAt && coupon.expiresAt < todayIst) {
    return {
      ok: false,
      error: `Coupon "${coupon.code}" expired on ${coupon.expiresAt}.`,
    };
  }

  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return {
      ok: false,
      error: `Coupon "${coupon.code}" has reached its usage limit.`,
    };
  }

  if (
    coupon.applicableCategory &&
    coupon.applicableCategory.toLowerCase() !== "all categories" &&
    params.categoryName &&
    coupon.applicableCategory.toLowerCase() !== params.categoryName.toLowerCase()
  ) {
    return {
      ok: false,
      error: `Coupon "${coupon.code}" applies only to ${coupon.applicableCategory}.`,
    };
  }

  const subtotal = Math.max(0, Math.round(params.subtotal));
  if (subtotal < coupon.minOrderValue) {
    return {
      ok: false,
      error: `Coupon "${coupon.code}" requires a minimum order of ₹${coupon.minOrderValue}.`,
    };
  }

  const rawDiscount =
    coupon.discountType === "percentage"
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  const cappedDiscount =
    coupon.maxDiscount > 0
      ? Math.min(rawDiscount, coupon.maxDiscount)
      : rawDiscount;

  const discountAmount = Math.max(0, Math.min(subtotal, cappedDiscount));
  const finalTotal = Math.max(1, subtotal - discountAmount);

  return {
    ok: true,
    coupon,
    discountAmount,
    finalTotal,
  };
}
