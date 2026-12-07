import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateEaReaction, type ReactionBar } from "./ea-reaction";
import { hasStrictH1Confluence, isH1Series } from "./strict-h1";
import type { SwingPriceAction } from "./swing-price-action";
import type { SwingSweep } from "./swing-sweep";

const pa: SwingPriceAction = { pattern: "pin", reacted: true, control: "sellers", text: "", held: true, settled: true, reversalShare: 70, reactionBars: 1 };
const sweep: SwingSweep = { status: "confirmed", level: 101, text: "", held: true, reactionBars: 1 };
const base: ReactionBar[] = Array.from({ length: 16 }, (_, t) => ({ t, o: 100, h: 101, l: 99, c: 100 }));
const swing: ReactionBar = { t: 16, o: 100, h: 103, l: 99, c: 100.5 };
const small: ReactionBar = { t: 17, o: 100.4, h: 100.6, l: 99.5, c: 99.7 };
const move: ReactionBar = { t: 18, o: 100.3, h: 100.5, l: 98.8, c: 99 };

describe("strict Terminal H1 confluence", () => {
  it("requires both tags, held evidence and the same confirmation candle", () => {
    assert.equal(hasStrictH1Confluence(pa, sweep, "high", 30), true);
    assert.equal(hasStrictH1Confluence(pa, undefined, "high", 30), false);
    assert.equal(hasStrictH1Confluence(undefined, sweep, "high", 30), false);
    assert.equal(hasStrictH1Confluence(pa, { ...sweep, held: false }, "high", 30), false);
    assert.equal(hasStrictH1Confluence(pa, { ...sweep, reactionBars: 2 }, "high", 30), false);
  });
  it("uses the 60% chart reversal-pressure boundary on each side", () => {
    assert.equal(hasStrictH1Confluence(pa, sweep, "high", 40), true);
    assert.equal(hasStrictH1Confluence(pa, sweep, "high", 40.01), false);
    const bullish = { ...pa, control: "buyers" as const };
    assert.equal(hasStrictH1Confluence(bullish, sweep, "low", 60), true);
    assert.equal(hasStrictH1Confluence(bullish, sweep, "low", 59.99), false);
    assert.equal(hasStrictH1Confluence(pa, sweep, "high", undefined), false);
    assert.equal(hasStrictH1Confluence(pa, sweep, "high", NaN), false);
  });
  it("isolates H1 and handles weekend gaps for callers without a series identity", () => {
    const bars = [0, 3600, 7200, 10800, 183600].map(time => ({ time }));
    for (const pair of ["XAUUSD", "EURUSD", "BTCUSD"]) {
      assert.equal(isH1Series(bars, `${pair}:3600`), true);
      assert.equal(isH1Series(bars, `${pair}:14400`), false);
      assert.equal(isH1Series(bars, `${pair}:900`), false);
    }
    assert.equal(isH1Series(bars), true);
    assert.equal(isH1Series([{ time: 0 }, { time: 900 }]), false);
  });
  it("does not freeze an isolated PA on Candle 1 before a joint Candle 2", () => {
    const isolated = { ...small, o: 100.8, c: 100.1, l: 99.9 };
    const later = { ...move, o: 100.7, c: 98.8, l: 98.5 };
    assert.equal(evaluateEaReaction([...base, swing, isolated], 16, "high").pa, "pin");
    const pending = evaluateEaReaction([...base, swing, isolated], 16, "high", true);
    assert.equal(pending.pa, "none");
    assert.equal(pending.expired, false);
    const joint = evaluateEaReaction([...base, swing, isolated, later], 16, "high", true);
    assert.notEqual(joint.pa, "none");
    assert.ok(joint.sweep > 0);
    assert.equal(joint.reaction, 2);
  });
  for (const [pair, factor] of [["XAUUSD", 30], ["EURUSD", 0.01], ["BTCUSD", 900]] as const) {
    it(`${pair}: rejects sub-0.35 ATR bodies, accepts closed Candle 2 and refuses a wick breach`, () => {
      const scaled = (b: ReactionBar): ReactionBar => ({ ...b, o: b.o * factor, h: b.h * factor, l: b.l * factor, c: b.c * factor });
      const bars = [...base, swing, small].map(scaled);
      const pending = evaluateEaReaction(bars, 16, "high", true);
      assert.equal(pending.pa, "none");
      assert.equal(pending.sweep, 0);
      assert.equal(pending.expired, false);
      const joint = evaluateEaReaction([...bars, scaled(move)], 16, "high", true);
      assert.notEqual(joint.pa, "none");
      assert.ok(joint.sweep > 0);
      assert.equal(joint.reaction, 2);
      const breached = evaluateEaReaction([...bars, scaled({ ...move, h: swing.h })], 16, "high", true);
      assert.equal(breached.sweep, 0);
      assert.equal(breached.expired, true);
    });
  }
});