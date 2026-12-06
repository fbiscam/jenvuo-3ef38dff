import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { planFeatures } from "./plan-features";

describe("billing plan features", () => {
  it("lists JX Bot in every funded plan", () => {
    for (const p of ["pro", "elite", "ultra", "premium", "vip"] as const) {
      expect(planFeatures(p).some((f) => f.includes("JX Bot"))).toBe(true);
    }
  });
  it("lists Terminal, News, API credit and keys", () => {
    const f = planFeatures("ultra");
    expect(f).toContain("Terminal paid strategies");
    expect(f).toContain("News");
    expect(f).toContain("$199.75 API credit");
    expect(f).toContain("9 API keys");
  });
});
