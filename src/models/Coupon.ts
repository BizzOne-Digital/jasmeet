import mongoose, { Schema, Document, Model } from "mongoose";

export const COUPON_TYPES = ["percentage", "fixed", "free_shipping"] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

export interface ICoupon extends Document {
  code: string;
  description: string;
  type: CouponType;
  /** Percent (1-100) for percentage, dollar amount for fixed, ignored for free_shipping */
  value: number;
  minSubtotal: number;
  startsAt?: Date | null;
  expiresAt?: Date | null;
  /** Total redemptions allowed. 0 = unlimited. */
  usageLimit: number;
  /** Redemptions allowed per customer email. 0 = unlimited. */
  perCustomerLimit: number;
  usedCount: number;
  /** If set, only these emails can use the code (influencers / selected customers). */
  allowedEmails: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CouponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: "" },
    type: { type: String, enum: COUPON_TYPES, required: true },
    value: { type: Number, default: 0, min: 0 },
    minSubtotal: { type: Number, default: 0, min: 0 },
    startsAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    usageLimit: { type: Number, default: 0, min: 0 },
    perCustomerLimit: { type: Number, default: 0, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    allowedEmails: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const Coupon: Model<ICoupon> =
  mongoose.models.Coupon || mongoose.model<ICoupon>("Coupon", CouponSchema);

export default Coupon;
