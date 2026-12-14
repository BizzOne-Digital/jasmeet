import Coupon, { type ICoupon } from "@/models/Coupon";
import Order from "@/models/Order";
import { round2 } from "@/lib/tax";

export interface CouponResult {
  ok: boolean;
  error?: string;
  coupon?: ICoupon;
  /** Amount taken off the merchandise subtotal */
  discount: number;
  /** True when shipping should be waived */
  freeShipping: boolean;
}

const fail = (error: string): CouponResult => ({
  ok: false,
  error,
  discount: 0,
  freeShipping: false,
});

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Single source of truth used by both the preview endpoint and order creation. */
export async function evaluateCoupon(input: {
  code: string;
  subtotal: number;
  email?: string;
}): Promise<CouponResult> {
  const code = normalizeCouponCode(input.code || "");
  if (!code) return fail("Enter a discount code.");

  const coupon = await Coupon.findOne({ code });
  if (!coupon || !coupon.isActive) return fail("This discount code is not valid.");

  const now = new Date();
  if (coupon.startsAt && coupon.startsAt > now) {
    return fail("This discount code is not active yet.");
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    return fail("This discount code has expired.");
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return fail("This discount code has reached its usage limit.");
  }
  if (input.subtotal < coupon.minSubtotal) {
    return fail(
      `This code requires a minimum order of $${coupon.minSubtotal.toFixed(2)}.`
    );
  }

  const email = (input.email || "").trim().toLowerCase();
  const restricted = coupon.allowedEmails.length > 0;
  if (restricted || coupon.perCustomerLimit > 0) {
    if (!email) return fail("Enter your email address to use this code.");
  }
  if (restricted && !coupon.allowedEmails.includes(email)) {
    return fail("This discount code is not available for this email address.");
  }
  if (coupon.perCustomerLimit > 0) {
    const used = await Order.countDocuments({
      couponCode: coupon.code,
      "shippingAddress.email": new RegExp(
        `^${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        "i"
      ),
      paymentStatus: { $in: ["paid", "test"] },
    });
    if (used >= coupon.perCustomerLimit) {
      return fail("You have already used this discount code.");
    }
  }

  let discount = 0;
  if (coupon.type === "percentage") {
    discount = round2((input.subtotal * Math.min(coupon.value, 100)) / 100);
  } else if (coupon.type === "fixed") {
    discount = round2(Math.min(coupon.value, input.subtotal));
  }

  return {
    ok: true,
    coupon,
    discount,
    freeShipping: coupon.type === "free_shipping",
  };
}

export async function redeemCoupon(code?: string | null) {
  if (!code) return;
  await Coupon.updateOne({ code }, { $inc: { usedCount: 1 } });
}
