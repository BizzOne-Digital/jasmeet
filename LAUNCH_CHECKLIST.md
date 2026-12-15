# Launch & Verification Checklist (coupons, tax toggle, reviews, content)

## A. Deploy steps (BizzOne)
- [ ] Merge PR `feature/coupons-reviews-tax` and deploy.
- [ ] Run `npx tsx scripts/apply-dayaura-fixes.ts` against the live database (deletes gift FAQ, sets returns to 7 days in stored content, creates `WELCOME10`).
- [ ] Confirm Admin > Settings > "Charge GST/HST at checkout" is OFF.

## B. Client verification
**First-order 10% (WELCOME10)**
- [ ] Newsletter sign-up message shows code WELCOME10.
- [ ] Checkout: enter WELCOME10 -> "applied", 10% off subtotal shown, total reduced.
- [ ] Same email cannot use WELCOME10 on a second paid order.
- [ ] Wrong/expired code shows a clear error.

**Coupon admin (Admin > Coupons)**
- [ ] Create a percentage, a fixed-amount and a free-shipping code; each works at checkout.
- [ ] Expiry date, usage limit and per-customer limit block use correctly.
- [ ] Email-restricted code works only for the listed email.
- [ ] Deactivate / delete a code; it stops working.

**Tax toggle**
- [ ] OFF: no tax line at checkout, order total has no tax.
- [ ] ON (test only, then switch back OFF): choosing Ontario shows HST 13%; total and Stripe payment match.

**Reviews**
- [ ] Submit a review on a product: message says it awaits approval; it is NOT visible publicly.
- [ ] Admin > Reviews: click Approve; review and star average appear on the product page.
- [ ] Unpublish / delete removes it.

**Content**
- [ ] Returns say 7 days on: homepage trust bar, product page, Shipping & Returns, FAQ.
- [ ] FAQ has no gift-messaging question.

**Orders**
- [ ] Admin order page and customer email show discount (and tax when ON).
