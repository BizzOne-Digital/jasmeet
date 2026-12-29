import { sendEmail } from "@/lib/email";
import { formatPrice } from "@/lib/utils";
import { round2 } from "@/lib/tax";
import type { ICoupon } from "@/models/Coupon";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || "https://dayaura.com";

function shell(title: string, body: string) {
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
  <h2 style="margin:0 0 16px">${title}</h2>${body}
  <p style="margin-top:28px;color:#666;font-size:13px">DAYAURA</p></div>`;
}

const codeBox = (code: string) =>
  `<p style="font-size:24px;letter-spacing:3px;font-weight:bold;background:#f5f0e6;padding:14px 18px;display:inline-block;margin:8px 0">${esc(code)}</p>`;

export function describeOffer(c: Pick<ICoupon, "type" | "value">): string {
  if (c.type === "percentage") return `${c.value}% off`;
  if (c.type === "fixed") return `${formatPrice(c.value)} off`;
  return "Free shipping";
}

export async function sendWelcomeEmail(to: string, code: string) {
  try {
    await sendEmail({
      to,
      subject: "Welcome to DAYAURA - your 10% off code",
      html: shell(
        "Welcome to DAYAURA",
        `<p>Thank you for joining our email list. Use this code at checkout for 10% off your first order:</p>
         ${codeBox(code)}
         <p>One use per customer. Enter the code in the order summary at checkout.</p>
         <p><a href="${siteUrl()}/shop">Start shopping</a></p>`
      ),
    });
  } catch (e) {
    console.error("[welcome email]", e);
  }
}

/** Sent when a creator-specific code is created. */
export async function sendCreatorCodeEmail(coupon: ICoupon) {
  if (!coupon.creatorEmail) return;
  try {
    const expiry = coupon.expiresAt
      ? `<li>Valid until: ${coupon.expiresAt.toISOString().slice(0, 10)}</li>`
      : "";
    const limit =
      coupon.usageLimit > 0
        ? `<li>Usage limit: ${coupon.usageLimit} orders</li>`
        : "";
    await sendEmail({
      to: coupon.creatorEmail,
      subject: `Your DAYAURA creator code: ${coupon.code}`,
      html: shell(
        `Hi ${esc(coupon.creatorName || "there")}, your code is ready`,
        `<p>Share this code with your audience:</p>
         ${codeBox(coupon.code)}
         <ul>
           <li>Customer discount: ${describeOffer(coupon)}</li>
           <li>Your commission: ${coupon.commissionPercent}% of each qualifying sale
           (order value after discount, excluding shipping and tax)</li>
           ${expiry}${limit}
         </ul>
         <p>You will receive an email each time an order is placed with your code.
         For privacy, customer details are never shared.</p>`
      ),
    });
  } catch (e) {
    console.error("[creator code email]", e);
  }
}

/** Sent per successful order. Contains NO customer personal information. */
export async function sendCreatorSaleEmail(
  coupon: ICoupon,
  sale: { netAmount: number; currency?: string }
) {
  if (!coupon.creatorEmail) return;
  try {
    const commission = round2((sale.netAmount * coupon.commissionPercent) / 100);
    const cur = sale.currency || "CAD";
    await sendEmail({
      to: coupon.creatorEmail,
      subject: `New sale with your code ${coupon.code}`,
      html: shell(
        "You earned a commission",
        `<p>An order was just placed using your code <strong>${esc(coupon.code)}</strong>.</p>
         <ul>
           <li>Sale amount: ${formatPrice(sale.netAmount, cur)} (after discount, excluding shipping and tax)</li>
           <li>Commission rate: ${coupon.commissionPercent}%</li>
           <li>Commission earned: <strong>${formatPrice(commission, cur)}</strong></li>
         </ul>
         <p style="color:#666;font-size:13px">Commission is confirmed after the return period.
         Customer details are not shared with creators.</p>`
      ),
    });
  } catch (e) {
    console.error("[creator sale email]", e);
  }
}
