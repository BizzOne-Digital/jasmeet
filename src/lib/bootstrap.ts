import { connectDB } from "@/lib/mongodb";
import FAQ from "@/models/FAQ";
import Coupon from "@/models/Coupon";
import AppFlag from "@/models/AppFlag";

export const WELCOME_CODE = "WELCOME10";

const RETURN_RE = /\b(14|30|fourteen|thirty)([- ])(day|days)\b/gi;
const to7 = (s: string) =>
  s.replace(RETURN_RE, (_m, _n, sep: string, unit: string) => `7${sep}${unit}`);

let running: Promise<void> | null = null;

async function run() {
  await connectDB();

  // Content fixes: idempotent, so safe to repeat on every cold start.
  await FAQ.deleteMany({ question: /gift/i });
  const stale = await FAQ.find({
    $or: [{ question: RETURN_RE }, { answer: RETURN_RE }],
  });
  for (const faq of stale) {
    faq.question = to7(faq.question);
    faq.answer = to7(faq.answer);
    await faq.save();
  }

  // Seed the welcome coupon exactly once, so deleting it later sticks.
  const seeded = await AppFlag.findOne({ key: "welcome-coupon-seeded" });
  if (!seeded) {
    await Coupon.updateOne(
      { code: WELCOME_CODE },
      {
        $setOnInsert: {
          code: WELCOME_CODE,
          description: "Welcome offer - 10% off first order",
          type: "percentage",
          value: 10,
          minSubtotal: 0,
          usageLimit: 0,
          perCustomerLimit: 1,
          usedCount: 0,
          allowedEmails: [],
          isActive: true,
        },
      },
      { upsert: true }
    );
    await AppFlag.updateOne(
      { key: "welcome-coupon-seeded" },
      { $setOnInsert: { key: "welcome-coupon-seeded" } },
      { upsert: true }
    );
  }
}

/** Applies required live-content fixes and seeds WELCOME10 once per deployment. */
export function ensureLiveContent(): Promise<void> {
  if (!running) {
    running = run().catch((err) => {
      running = null; // retry on next request
      console.error("[bootstrap]", err);
    });
  }
  return running;
}
