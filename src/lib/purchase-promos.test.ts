import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PURCHASE_OFFERS, purchasePromoQuote, type PurchasePromo } from "./purchase-promos";
import { PAID_PLAN_IDS, PLAN_API_CREDIT, planOrderCovers } from "./plan-pricing";
const now = Date.parse("2026-12-06T07:00:00Z");
const promo = (code: string): PurchasePromo => {
  const p = PURCHASE_OFFERS.find(p => p.code === code)!;
  return { code, discount_pct: p.percent, first_purchase_only: p.firstPurchaseOnly, starts_at: p.startsAt, ends_at: p.endsAt, active: true };
};
const quote = (code = "FIRST30", extra = {}) => purchasePromoQuote({ planId: "ultra", code, promo: promo(code), hasPaidPurchase: false, alreadyClaimed: false, now, ...extra });
describe("paid plan purchase offers", () => {
  for (const [code, expected] of [["FIRST30", [139.30]], ["CYBERMONDAY20", [159.20]]] as const) {
    PAID_PLAN_IDS.forEach((id, i) => it(`${code} discounts ${id} and preserves its full API credit`, () => {
      const q = quote(code, { planId: id });
      assert.equal(q.payUsd, expected[i]);
      assert.equal(q.creditUsd, PLAN_API_CREDIT[id]);
      assert.equal(q.error, null);
      assert.equal(planOrderCovers({ planId: id, payUsd: q.payUsd, discountUsd: q.bonusUsd }), true);
      assert.equal(planOrderCovers({ planId: id, payUsd: q.payUsd - 1, discountUsd: q.bonusUsd }), false);
    }));
  }
  it("first purchase excludes previously approved paid purchases", () => assert.match(quote("FIRST30", { hasPaidPurchase: true }).error!, /first paid plan/));
  it("event offer allows existing purchasers", () => assert.equal(quote("CYBERMONDAY20", { hasPaidPurchase: true }).error, null));
  it("either offer is one-use per account", () => {
    for (const code of ["FIRST30", "CYBERMONDAY20"]) assert.match(quote(code, { alreadyClaimed: true }).error!, /already used/);
  });
  it("event starts inclusively and ends exclusively after one week", () => {
    const p = promo("CYBERMONDAY20");
    assert.equal(Date.parse(p.ends_at!) - Date.parse(p.starts_at), 7 * 86400000);
    assert.match(quote(p.code, { now: Date.parse(p.starts_at) - 1 }).error!, /not active/);
    assert.equal(quote(p.code, { now: Date.parse(p.starts_at) }).error, null);
    assert.equal(quote(p.code, { now: Date.parse(p.ends_at!) - 1 }).error, null);
    assert.match(quote(p.code, { now: Date.parse(p.ends_at!) }).error!, /not active/);
  });
  it("does not stack codes or redeem gifts against a purchase", () => {
    for (const code of ["FIRST30 CYBERMONDAY20", "JNV-PRO-1M-GIFT", "CREDIT35"]) assert.match(purchasePromoQuote({ planId: "ultra", code, promo: null, hasPaidPurchase: false, alreadyClaimed: false, now }).error!, /Invalid/);
  });
  it("normalizes code whitespace without accepting an invalid tier", () => {
    assert.equal(quote("FIRST30", { code: " first30 " }).payUsd, 139.3);
    assert.match(quote("FIRST30", { planId: "free" }).error!, /Pick a plan/);
  });
  it("inactive offers and tampered percentages fail closed", () => {
    assert.match(quote("FIRST30", { promo: { ...promo("FIRST30"), active: false } }).error!, /Invalid/);
    assert.match(quote("FIRST30", { promo: { ...promo("FIRST30"), discount_pct: 100 } }).error!, /Invalid/);
  });
});

it("legacy tiers cannot be newly quoted", () => { for (const planId of ["pro", "elite", "premium", "vip"]) assert.match(purchasePromoQuote({ planId, promo: null, hasPaidPurchase: false, alreadyClaimed: false }).error!, /Pick a plan/); });
