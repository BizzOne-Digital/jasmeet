import { z } from "zod";
import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import Review from "@/models/Review";
import Product from "@/models/Product";
import { revalidateProductPaths } from "@/lib/revalidate";
import { jsonSuccess, jsonError, handleRouteError } from "@/lib/api-response";

type RouteParams = { params: Promise<{ id: string }> };

async function revalidateFor(productId: string) {
  const product = await Product.findById(productId).select("slug");
  revalidateProductPaths(product?.slug);
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    const { isVisible } = z
      .object({ isVisible: z.boolean() })
      .parse(await request.json());
    await connectDB();
    const review = await Review.findByIdAndUpdate(id, { isVisible }, { new: true });
    if (!review) return jsonError("Review not found", 404);
    await revalidateFor(review.productId);
    return jsonSuccess(review);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    await connectDB();
    const review = await Review.findByIdAndDelete(id);
    if (!review) return jsonError("Review not found", 404);
    await revalidateFor(review.productId);
    return jsonSuccess({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
