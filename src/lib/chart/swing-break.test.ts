import { describe, it as test } from "node:test";
import { expect } from "./test-expect";
import { computeSwingBreakPlan, swingBreakFor } from "./swing-break";

type B = { t: number; o: number; h: number; l: number; c: number };
const bar = (i: number, o: number, h: number, l: number, c: number): B => ({ t: i, o, h, l, c });
const base = (): B[] => Array.from({ length: 15 }, (_, i) => bar(i, 100, 101, 99, 100));

describe("swing break", () => {
  test("buy when a later body closes above the swing-low candle high; SL under wick", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98)); // swing low candle (high 99.5)
    b.push(bar(16, 98, 100.5, 97.8, 100.2)); // closes above 99.5
    const p = swingBreakFor(b, 15, "low")!;
    expect(p.side).toBe("BUY");
    expect(p.entry).toBe(100.2);
    expect(p.sl < 97).toBe(true);
  });
  test("sell when a body closes below the swing-high candle low", () => {
    const b = base();
    b.push(bar(15, 101, 103, 100.5, 102));
    b.push(bar(16, 102, 102.2, 99.8, 100));
    expect(swingBreakFor(b, 15, "high")!.side).toBe("SELL");
  });
  test("wick alone beyond the swing candle is not an entry", () => {
    const b = base();
    b.push(bar(15, 99, 99.5, 97, 98));
    b.push(bar(16, 98, 100, 97.8, 99));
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
});
