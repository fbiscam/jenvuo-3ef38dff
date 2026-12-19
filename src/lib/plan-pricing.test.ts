import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { planPrice, planCoveredBy, orderCreditToAdd, PLAN_API_CREDIT, planOrderCovers, FOUNDING_API_CREDIT } from "./plan-pricing";

describe("plan pricing", () => {
  const tiers = [
    ["pro", 29, 10], ["elite", 49, 20], ["ultra", 199, 47],
  ] as const;
  for (const [id, price, credit] of tiers) {
    it(`${id} charges $${price} monthly and grants only $${credit} API credit`, () => {
      expect(planPrice(id)).toBe(price);
      expect(planPrice(id, false)).toBe(price);
      expect(PLAN_API_CREDIT[id]).toBe(credit);
      expect(orderCreditToAdd({ planId: id, topupCreditUsd: price })).toBe(credit);
    });
    it(`${id} refuses underpayment`, () => {
      expect(planOrderCovers({ planId: id, payUsd: price - 1 })).toBe(false);
      expect(planOrderCovers({ planId: id, payUsd: price })).toBe(true);
      expect(planCoveredBy(price)).toBe(id === "ultra" ? id : null);
    });
  }
  it("Founding uses the corresponding fixed API allocation", () => {
    expect(FOUNDING_API_CREDIT).toEqual({ pro: 10, elite: 20 });
  });
  it("the switch credit cannot be awarded twice", () => {
    expect(orderCreditToAdd({ planId: "elite", topupCreditUsd: 449, gainedFromPlanSwitch: 20 })).toBe(0);
    expect(orderCreditToAdd({ planId: "elite", topupCreditUsd: 449, gainedFromPlanSwitch: 19 })).toBe(1);
  });
  it("Free and unknown plan orders never count as paid plans", () => {
    expect(planCoveredBy(28)).toBe(null);
    expect(planOrderCovers({ planId: "free", payUsd: 2499 })).toBe(false);
  });
});

import { paidPeriodEnd } from "./plan-pricing";
describe("paid plan period", () => {
  const now = Date.parse("2026-11-18T00:00:00Z");
  it("a new or switched plan runs 30 days from payment", () => {
    expect(paidPeriodEnd({ samePlan: false, currentEnd: "2026-11-25T00:00:00Z", now })).toBe("2026-12-18T00:00:00.000Z");
    expect(paidPeriodEnd({ samePlan: false, currentEnd: null, now })).toBe("2026-12-18T00:00:00.000Z");
  });
  it("paying again for the same plan adds 30 days to the time left", () => {
    expect(paidPeriodEnd({ samePlan: true, currentEnd: "2026-11-25T00:00:00Z", now })).toBe("2026-12-25T00:00:00.000Z");
  });
  it("a same-plan payment after the period ended starts from the payment", () => {
    expect(paidPeriodEnd({ samePlan: true, currentEnd: "2026-11-01T00:00:00Z", now })).toBe("2026-12-18T00:00:00.000Z");
  });
});

import { DEFAULT_BILLING_CYCLE } from "./plan-pricing";
it("new billing defaults to monthly only", () => expect(DEFAULT_BILLING_CYCLE).toBe("monthly"));

import { currentPlanBasis } from "./plan-pricing";
describe("current plan basis", () => {
  it("a paid plan is billed monthly, so only the monthly column marks it current", () => {
    expect(currentPlanBasis("pro")).toBe("monthly");
    expect(currentPlanBasis("elite")).toBe("monthly");
    expect(currentPlanBasis("ultra")).toBe("monthly");
  });
  it("Free costs nothing on either basis, so both columns may mark it current", () => {
    expect(currentPlanBasis("free")).toBe("both");
    expect(currentPlanBasis(null)).toBe("both");
    expect(currentPlanBasis(undefined)).toBe("both");
  });
});

import { PAID_PLAN_IDS, isPurchasablePlanId } from "./plan-pricing";
it("only the $199 Ultra plan is available for new purchases", () => {
  expect(PAID_PLAN_IDS).toEqual(["ultra"]);
  expect(isPurchasablePlanId("ultra")).toBe(true);
  for (const id of ["pro", "elite", "premium", "vip", "free"]) expect(isPurchasablePlanId(id)).toBe(false);
  expect(planOrderCovers({planId: "ultra", payUsd: 198})).toBe(false);
  expect(planOrderCovers({planId: "ultra", payUsd: 199})).toBe(true);
  expect(orderCreditToAdd({planId: "ultra", topupCreditUsd: 199})).toBe(47);
});
