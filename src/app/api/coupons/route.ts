import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import Coupon from "@/models/Coupon";
import { couponCreateSchema } from "@/lib/validations/api";
import { jsonSuccess, handleRouteError } from "@/lib/api-response";
import { couponFromInput } from "@/lib/coupon-input";

export async function GET() {
  try {
    await requireAdmin();
    await connectDB();
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    return jsonSuccess(coupons);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const data = couponCreateSchema.parse(await request.json());
    await connectDB();
    const coupon = await Coupon.create(couponFromInput(data));
    return jsonSuccess(coupon, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
