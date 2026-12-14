import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { evaluateCoupon } from "@/lib/coupons";
import { jsonSuccess, jsonError, handleRouteError } from "@/lib/api-response";

const schema = z.object({
  code: z.string().min(1).max(40),
  subtotal: z.number().min(0),
  email: z.string().optional(),
});

/** Public preview only. The order endpoint re-validates with server-side prices. */
export async function POST(request: Request) {
  try {
    const { code, subtotal, email } = schema.parse(await request.json());
    await connectDB();
    const result = await evaluateCoupon({ code, subtotal, email });
    if (!result.ok || !result.coupon) {
      return jsonError(result.error || "Invalid discount code", 400);
    }
    return jsonSuccess({
      code: result.coupon.code,
      type: result.coupon.type,
      value: result.coupon.value,
      discount: result.discount,
      freeShipping: result.freeShipping,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
