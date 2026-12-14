/**
 * One-time content fixes for the LIVE database (seed.ts only affects fresh DBs).
 *   - Deletes the "gift messaging" FAQ
 *   - Changes return windows (14 / 30 days) to 7 days in FAQs and CMS page sections
 *   - Creates a WELCOME10 (10% off) coupon if it does not exist
 * Run with the production URI in .env.local:  npx tsx scripts/apply-dayaura-fixes.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  for (const raw of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (/^(".*"|'.*')$/.test(value)) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const RETURN_RE = /\b(14|30|fourteen|thirty)([- ])(day|days)\b/gi;
const fix = (s: string) =>
  s.replace(RETURN_RE, (_m, _n, sep, unit) => `7${sep}${unit}`);

async function main() {
  loadEnvLocal();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI missing");
  await mongoose.connect(uri);
  const db = mongoose.connection.db!;

  const gift = await db
    .collection("faqs")
    .deleteMany({ question: { $regex: /gift/i } });
  console.log(`Deleted gift FAQs: ${gift.deletedCount}`);

  for (const [coll, fields] of [
    ["faqs", ["question", "answer"]],
    ["pages", ["title", "description", "seoTitle", "seoDescription"]],
    ["pagesections", ["heading", "subheading", "body", "title"]],
  ] as const) {
    for (const doc of await db.collection(coll).find({}).toArray()) {
      const $set: Record<string, string> = {};
      for (const f of fields) {
        const v = doc[f];
        if (typeof v === "string" && RETURN_RE.test(v)) {
          RETURN_RE.lastIndex = 0;
          $set[f] = fix(v);
        }
        RETURN_RE.lastIndex = 0;
      }
      if (Object.keys($set).length) {
        await db.collection(coll).updateOne({ _id: doc._id }, { $set });
        console.log(`Updated ${coll} ${doc._id}:`, Object.keys($set).join(", "));
      }
    }
  }
  console.log(
    "Note: check Admin > Pages for any 'Returns' text stored in other fields/items (e.g. trust-bar items) and edit manually if needed."
  );

  const coupons = db.collection("coupons");
  if (!(await coupons.findOne({ code: "WELCOME10" }))) {
    await coupons.insertOne({
      code: "WELCOME10",
      description: "Welcome offer - 10% off",
      type: "percentage",
      value: 10,
      minSubtotal: 0,
      startsAt: null,
      expiresAt: null,
      usageLimit: 0,
      perCustomerLimit: 1,
      usedCount: 0,
      allowedEmails: [],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log("Created coupon WELCOME10");
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
