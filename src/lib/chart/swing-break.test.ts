import { describe, it as test } from "node:test";
import { expect } from "./test-expect";
import { computeSwingBreakPlan, swingBreakFor } from "./swing-break";

type B = { t: number; o: number; h: number; l: number; c: number };
const bar = (i: number, o: number, h: number, l: number, c: number): B => ({ t: i, o, h, l, c });
const base = (): B[] => Array.from({ length: 15 }, (_, i) => bar(i, 100, 101, 99, 100));

describe("swing break", () => {
  test("buy at the first body break without waiting for the opposite wick; SL under wick", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98)); // swing low candle (high 99.5)
    b.push(bar(16, 98, 99.4, 97.8, 99.2)); // body broken, wick high 99.5 not broken
    const p = swingBreakFor(b, 15, "low")!;
    expect(p.side).toBe("BUY");
    expect(p.entry).toBe(99.2);
    expect(p.sl < 97).toBe(true);
  });
  test("sell on the earlier body-break candle, not the later wick-break candle", () => {
    const b = base();
    b.push(bar(15, 101, 103, 100.5, 102));
    b.push(bar(16, 102, 102.2, 100.6, 100.8));
    b.push(bar(17, 100.8, 101, 99.8, 100));
    const p = swingBreakFor(b, 15, "high")!;
    expect(p.side).toBe("SELL");
    expect(p.entryT).toBe(16);
    expect(p.entry).toBe(100.8);
    expect(p.tp2).toBe(p.entry - (p.sl - p.entry) * 3);
  });
  test("wick alone beyond the swing candle is not an entry", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98));
    b.push(bar(16, 98, 100, 97.8, 98.5));
    expect(swingBreakFor(b, 15, "low")).toBe(null);
  });
  test("swing low taken before the break cancels the setup", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98));
    b.push(bar(16, 98, 98.5, 96.5, 98));
    b.push(bar(17, 98, 100.5, 97.8, 100.2));
    expect(swingBreakFor(b, 15, "low")).toBe(null);
  });
  test("plan is dropped once SL is hit", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98));
    b.push(bar(16, 98, 100.5, 97.8, 100.2));
    b.push(bar(17, 100, 100.1, 96, 96.5));
    expect(computeSwingBreakPlan(b, [{ index: 15, kind: "low" }])).toBe(null);
  });
  test("SELL TP1 follows a fresh live low and moves with its wick; SL and TP2 stay fixed", () => {
    const b = base();
    b.push(bar(15, 101, 103, 100.5, 102), bar(16, 102, 102.2, 100.6, 100.8));
    const swings = [{ index: 15, kind: "high" as const }];
    const original = computeSwingBreakPlan(b, swings)!;
    const targets = [{ t: 17, kind: "low" as const, price: 99 }];
    const p = computeSwingBreakPlan(b, swings, targets)!;
    expect(p.tp1).toBe(99);
    expect(p.entry).toBe(original.entry);
    expect(p.sl).toBe(original.sl);
    expect(p.tp2).toBe(original.tp2);
    targets[0].price = 98.5;
    expect(computeSwingBreakPlan(b, swings, targets)!.tp1).toBe(98.5);
  });
  test("BUY TP1 uses the newest fresh high, including the forming swing", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98), bar(16, 98, 99.4, 97.8, 99.2));
    const p = computeSwingBreakPlan(b, [{ index: 15, kind: "low" }], [
      { t: 17, kind: "high", price: 101 },
      { t: 18, kind: "high", price: 100.5 },
    ])!;
    expect(p.tp1).toBe(100.5);
  });
  test("pre-entry, wrong-kind and loss-side swings cannot replace TP1", () => {
    const b = base();
    b.push(bar(15, 101, 103, 100.5, 102), bar(16, 102, 102.2, 100.6, 100.8));
    const swings = [{ index: 15, kind: "high" as const }];
    const p = computeSwingBreakPlan(b, swings)!;
    expect(computeSwingBreakPlan(b, swings, [
      { t: 15, kind: "low", price: 99 },
      { t: 17, kind: "high", price: 99 },
      { t: 18, kind: "low", price: 101 },
    ])!.tp1).toBe(p.tp1);
  });
});


describe("Terminal retest strategy", () => {
  test("SELL: no entry on candle 2, enters on retest rejection below its low", () => {
    const b = base();
    b.push(bar(15, 100, 103, 99, 100), bar(16, 100, 102, 95, 96));
    expect(swingBreakFor(b, 15, "high", { shield: true })).toBe(null);
    b.push(bar(17, 96, 96.5, 93, 94));
    expect(swingBreakFor(b, 15, "high", { shield: true })).toBe(null);
    b.push(bar(18, 94, 96, 93.5, 95.5)); // touches, closes above line: no rejection
    expect(swingBreakFor(b, 15, "high", { shield: true })).toBe(null);
    b.push(bar(19, 95.5, 97, 94, 94.5)); // green or red irrelevant, wick above, body below
    const p = swingBreakFor(b, 15, "high", { shield: true })!;
    expect(p.side).toBe("SELL");
    expect(p.entryT).toBe(19);
    expect(p.sl > 102).toBe(true);
    expect(p.sl < 103).toBe(true);
  });
  test("BUY mirrors with candle 2 high as the line", () => {
    const b = base();
    b.push(bar(15, 100, 101, 97, 100), bar(16, 100, 105, 98, 104), bar(17, 104, 107, 104, 106), bar(18, 106, 106, 104.5, 105.5));
    const p = swingBreakFor(b, 15, "low", { shield: true })!;
    expect(p.side).toBe("BUY");
    expect(p.entryT).toBe(18);
  });
  test("candle 2 not bigger than swing candle: no setup", () => {
    const b = base();
    b.push(bar(15, 100, 103, 99, 100), bar(16, 100, 101, 98, 99), bar(17, 99, 99, 96, 97), bar(18, 97, 98.5, 96, 97.5));
    expect(swingBreakFor(b, 15, "high", { shield: true })).toBe(null);
  });
  test("wick through the swing high before retest cancels", () => {
    const b = base();
    b.push(bar(15, 100, 103, 99, 100), bar(16, 100, 102, 95, 96), bar(17, 96, 96.5, 93, 94), bar(18, 94, 104, 93.5, 94.5));
    expect(swingBreakFor(b, 15, "high", { shield: true })).toBe(null);
  });
});
