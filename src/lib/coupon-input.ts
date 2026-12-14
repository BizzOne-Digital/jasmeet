/** Normalizes validated admin input into a Coupon document shape. */
export function couponFromInput(data: Record<string, unknown>) {
  const out: Record<string, unknown> = { ...data };
  if (typeof out.code === "string") out.code = out.code.trim().toUpperCase();
  if (Array.isArray(out.allowedEmails)) {
    out.allowedEmails = [
      ...new Set(
        (out.allowedEmails as string[]).map((e) => e.trim().toLowerCase())
      ),
    ];
  }
  if ("startsAt" in out) out.startsAt = out.startsAt ? new Date(out.startsAt as string) : null;
  if ("expiresAt" in out) {
    // Expire at the end of the chosen day
    out.expiresAt = out.expiresAt
      ? new Date(`${String(out.expiresAt).slice(0, 10)}T23:59:59.999`)
      : null;
  }
  if (out.type === "free_shipping") out.value = 0;
  return out;
}
