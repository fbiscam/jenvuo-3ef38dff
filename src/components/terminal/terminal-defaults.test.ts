import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_SMC } from "@/lib/chart/smc-overlay";
import { DEFAULT_TERMINAL_INDICATORS, DEFAULT_TERMINAL_TIMEFRAME } from "./terminal-defaults";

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
