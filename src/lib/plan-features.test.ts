import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { planFeatures } from "./plan-features";

describe("billing plan features", () => {
  it("receiver is offered only on Ultra", () => {
    for (const p of ["pro", "elite", "ultra", "premium", "vip"] as const) {
      expect(planFeatures(p).some((f) => f.includes("Gold M30 receiver"))).toBe(p === "ultra");
    }
  });
  it("lists Terminal, News, API credit and keys", () => {
    const f = planFeatures("ultra");
    expect(f).toContain("Terminal paid strategies");
    expect(f).toContain("24/7 Terminal · All indicators");
    expect(f).toContain("News for 3 pairs");
    expect(f).toContain("$47 API credit");
    expect(f).toContain("9 API keys");
  });
});
