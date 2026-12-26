import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_SMC } from "@/lib/chart/smc-overlay";
import { withoutZoneStrategies, DEFAULT_TERMINAL_INDICATORS, DEFAULT_TERMINAL_TIMEFRAME } from "./terminal-defaults";

describe("clean Terminal defaults", () => {
  it("starts a new chart on 30M without technical indicators", () => {
    assert.equal(DEFAULT_TERMINAL_TIMEFRAME, "30m");
    assert.deepEqual(DEFAULT_TERMINAL_INDICATORS, []);
  });

  it("keeps only High/Low, BOS/CHoCH, price action and fresh sweeps visible", () => {
    const expected = {
      structure: true,
      simpleSwings: true,
      breaks: true,
      priceAction: true,
      swingSweep: true,
      pressure: false,
      fvg: false,
      orderBlocks: false,
      liquidity: false,
      projection: false,
      sdZones: false,
      sdStrategy: false,
      sdHistory: false,
      sweeps: false,
      freshFvg: false,
      swingFvgs: false,
    } as const;
    for (const [key, value] of Object.entries(expected)) {
      assert.equal(DEFAULT_SMC[key as keyof typeof expected], value, key);
    }
  });
});

it("keeps retired zone strategies off even in an older saved chart", () => {
  const clean = withoutZoneStrategies({ sdZones: true, sdStrategy: true, sdHistory: true, sdPlan: true, priceAction: false, swingSweep: true });
  assert.equal(clean.sdZones, false); assert.equal(clean.sdStrategy, false); assert.equal(clean.sdHistory, false); assert.equal(clean.sdPlan, false);
  assert.equal(clean.priceAction, false); assert.equal(clean.swingSweep, true);
});
