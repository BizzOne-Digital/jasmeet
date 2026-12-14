import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import Coupon from "@/models/Coupon";
import { couponUpdateSchema } from "@/lib/validations/api";
import { jsonSuccess, jsonError, handleRouteError } from "@/lib/api-response";
import { couponFromInput } from "@/lib/coupon-input";

type RouteParams = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    const data = couponUpdateSchema.parse(await request.json());
    await connectDB();
    const coupon = await Coupon.findByIdAndUpdate(id, couponFromInput(data), {
      new: true,
      runValidators: true,
    });
    if (!coupon) return jsonError("Coupon not found", 404);
    return jsonSuccess(coupon);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    await connectDB();
    const coupon = await Coupon.findByIdAndDelete(id);
    if (!coupon) return jsonError("Coupon not found", 404);
    return jsonSuccess({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
