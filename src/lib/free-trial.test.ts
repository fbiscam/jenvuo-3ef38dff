import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { TRIAL_API_RPM, trialRateBlock } from "./free-trial";
import { getPlanApiRpm, getPlanDailyTokenLimit, planRateBlock } from "./plan-entitlements";

describe("API requests per minute by plan", () => {
  it("Free 10, Pro 10, Elite 15, Ultra 25, Premium 120, VIP 150", () => {
    expect(TRIAL_API_RPM).toBe(10);
    expect(getPlanApiRpm("free")).toBe(10);
    expect(getPlanApiRpm("pro")).toBe(10);
    expect(getPlanApiRpm("elite")).toBe(15);
    expect(getPlanApiRpm("ultra")).toBe(25);
  });
  it("allows the 10th Pro call in a minute and blocks the 11th", () => {
    expect(planRateBlock({ planId: "pro", requestsLastMinute: 9 })).toBe(null);
    expect(planRateBlock({ planId: "pro", requestsLastMinute: 10 }) !== null).toBe(true);
  });
  it("blocks the 11th Free call in a minute", () => {
    expect(trialRateBlock({ isFreeTrial: true, requestsLastMinute: 9 })).toBe(null);
    expect(trialRateBlock({ isFreeTrial: true, requestsLastMinute: 10 }) !== null).toBe(true);
  });
});

describe("daily token limits by plan", () => {
  it("Free 1M, Pro 1M, Elite 2M, Ultra 2M", () => {
    expect(getPlanDailyTokenLimit("free")).toBe(1_000_000);
    expect(getPlanDailyTokenLimit("pro")).toBe(1_000_000);
    expect(getPlanDailyTokenLimit("elite")).toBe(2_000_000);
    expect(getPlanDailyTokenLimit("ultra")).toBe(2_000_000);
  });
});

for (const [plan, rpm, tokens] of [["pro",10,1_000_000],["elite",15,2_000_000],["ultra",25,2_000_000],["premium",120,25_000_000],["vip",150,30_000_000]] as const) {
  it(`${plan} enforces the confirmed RPM boundary`, () => {
    expect(getPlanApiRpm(plan)).toBe(rpm);
    expect(planRateBlock({ planId: plan, requestsLastMinute: rpm - 1 })).toBe(null);
    expect(planRateBlock({ planId: plan, requestsLastMinute: rpm }) !== null).toBe(true);
  });
  it(`${plan} has the confirmed daily token ceiling`, () => expect(getPlanDailyTokenLimit(plan)).toBe(tokens));
}
