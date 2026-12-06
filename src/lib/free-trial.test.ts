import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { TRIAL_API_RPM, trialRateBlock } from "./free-trial";
import { getPlanApiRpm, getPlanDailyTokenLimit, planRateBlock } from "./plan-entitlements";

describe("API requests per minute by plan", () => {
  it("Free 10, Pro 25, Elite 50, Ultra 100, Premium 120, VIP 150", () => {
    expect(TRIAL_API_RPM).toBe(10);
    expect(getPlanApiRpm("free")).toBe(10);
    expect(getPlanApiRpm("pro")).toBe(25);
    expect(getPlanApiRpm("elite")).toBe(50);
    expect(getPlanApiRpm("ultra")).toBe(100);
  });
  it("allows the 25th Pro call in a minute and blocks the 26th", () => {
    expect(planRateBlock({ planId: "pro", requestsLastMinute: 24 })).toBe(null);
    expect(planRateBlock({ planId: "pro", requestsLastMinute: 25 }) !== null).toBe(true);
  });
  it("blocks the 11th Free call in a minute", () => {
    expect(trialRateBlock({ isFreeTrial: true, requestsLastMinute: 9 })).toBe(null);
    expect(trialRateBlock({ isFreeTrial: true, requestsLastMinute: 10 }) !== null).toBe(true);
  });
});

describe("daily token limits by plan", () => {
  it("Free 1M, Pro 5M, Elite 12M, Ultra 24M", () => {
    expect(getPlanDailyTokenLimit("free")).toBe(1_000_000);
    expect(getPlanDailyTokenLimit("pro")).toBe(5_000_000);
    expect(getPlanDailyTokenLimit("elite")).toBe(12_000_000);
    expect(getPlanDailyTokenLimit("ultra")).toBe(24_000_000);
  });
});

for (const [plan, rpm, tokens] of [["pro",25,5_000_000],["elite",50,12_000_000],["ultra",100,24_000_000],["premium",120,25_000_000],["vip",150,30_000_000]] as const) {
  it(`${plan} enforces the confirmed RPM boundary`, () => {
    expect(getPlanApiRpm(plan)).toBe(rpm);
    expect(planRateBlock({ planId: plan, requestsLastMinute: rpm - 1 })).toBe(null);
    expect(planRateBlock({ planId: plan, requestsLastMinute: rpm }) !== null).toBe(true);
  });
  it(`${plan} has the confirmed daily token ceiling`, () => expect(getPlanDailyTokenLimit(plan)).toBe(tokens));
}
