import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { TRIAL_API_RPM, trialRateBlock } from "./free-trial";
import { getPlanApiRpm, getPlanDailyTokenLimit, planRateBlock } from "./plan-entitlements";

describe("API requests per minute by plan", () => {
  it("Free 10, Pro 15, Elite 30, Ultra 60, Premium 120, VIP 150", () => {
    expect(TRIAL_API_RPM).toBe(10);
    expect(getPlanApiRpm("free")).toBe(10);
    expect(getPlanApiRpm("pro")).toBe(15);
    expect(getPlanApiRpm("elite")).toBe(30);
    expect(getPlanApiRpm("ultra")).toBe(60);
  });
  it("allows the 15th Pro call in a minute and blocks the 16th", () => {
    expect(planRateBlock({ planId: "pro", requestsLastMinute: 14 })).toBe(null);
    expect(planRateBlock({ planId: "pro", requestsLastMinute: 15 }) !== null).toBe(true);
  });
  it("blocks the 11th Free call in a minute", () => {
    expect(trialRateBlock({ isFreeTrial: true, requestsLastMinute: 9 })).toBe(null);
    expect(trialRateBlock({ isFreeTrial: true, requestsLastMinute: 10 }) !== null).toBe(true);
  });
});

describe("daily token limits by plan", () => {
  it("Free 1M, Pro 2.5M, Elite 6M, Ultra 12M", () => {
    expect(getPlanDailyTokenLimit("free")).toBe(1_000_000);
    expect(getPlanDailyTokenLimit("pro")).toBe(2_500_000);
    expect(getPlanDailyTokenLimit("elite")).toBe(6_000_000);
    expect(getPlanDailyTokenLimit("ultra")).toBe(12_000_000);
  });
});

for (const [plan, rpm, tokens] of [["pro",15,2_500_000],["elite",30,6_000_000],["ultra",60,12_000_000],["premium",120,25_000_000],["vip",150,30_000_000]] as const) {
  it(`${plan} enforces the confirmed RPM boundary`, () => {
    expect(getPlanApiRpm(plan)).toBe(rpm);
    expect(planRateBlock({ planId: plan, requestsLastMinute: rpm - 1 })).toBe(null);
    expect(planRateBlock({ planId: plan, requestsLastMinute: rpm }) !== null).toBe(true);
  });
  it(`${plan} has the confirmed daily token ceiling`, () => expect(getPlanDailyTokenLimit(plan)).toBe(tokens));
}
