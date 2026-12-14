import { connectDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";
import Review from "@/models/Review";
import Product from "@/models/Product";
import { reviewCreateSchema, objectIdSchema } from "@/lib/validations/api";
import { stripHtml } from "@/lib/sanitize";
import { revalidateProductPaths } from "@/lib/revalidate";
import { jsonSuccess, jsonError, handleRouteError } from "@/lib/api-response";

/** Public: ?productId=... lists visible reviews. Admin: ?all=true lists everything. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    await connectDB();

    if (searchParams.get("all") === "true") {
      await requireAdmin();
      const reviews = await Review.find().sort({ createdAt: -1 }).limit(500).lean();
      const products = await Product.find({
        _id: { $in: [...new Set(reviews.map((r) => r.productId))] },
      })
        .select("name slug")
        .lean();
      const byId = new Map(products.map((p) => [String(p._id), p]));
      return jsonSuccess(
        reviews.map((r) => ({
          ...r,
          productName: byId.get(r.productId)?.name || "Deleted product",
        }))
      );
    }

    const productId = objectIdSchema.parse(searchParams.get("productId"));
    const reviews = await Review.find({ productId, isVisible: true })
      .select("-email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return jsonSuccess(reviews);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const data = reviewCreateSchema.parse(await request.json());
    await connectDB();

    const product = await Product.findById(data.productId).select("slug status");
    if (!product || product.status !== "published") {
      return jsonError("Product not found", 404);
    }

    const email = data.email.toLowerCase();
    if (await Review.exists({ productId: data.productId, email })) {
      return jsonError("You have already reviewed this product.", 409);
    }

    const review = await Review.create({
      productId: data.productId,
      email,
      rating: data.rating,
      name: stripHtml(data.name),
      title: stripHtml(data.title),
      comment: stripHtml(data.comment),
    });

    revalidateProductPaths(product.slug);
    const { email: _omit, ...publicReview } = review.toObject();
    void _omit;
    return jsonSuccess(publicReview, 201);
  } catch (error) {
    return handleRouteError(error);
  }
}
