import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { is30mEntrySpike } from "./entry-spike";
import { confirmationTrade } from "./confirmation-trade";
import { computeSmcOverlay } from "./smc-overlay";
import type { ReactionBar } from "./ea-reaction";

const rows = (range: number, step = 1800000): ReactionBar[] => [
  ...Array.from({ length: 20 }, (_, i) => ({ t: i * step, o: 100, h: 105, l: 95, c: 100 })),
  { t: 20 * step, o: 100, h: 100 + range / 2, l: 100 - range / 2, c: 101 },
];
const anchor = { t: 18 * 1800000, price: 95, kind: "low" as const, swingT: 18 * 1800000, confirmedT: 20 * 1800000 };

describe("30M extreme confirmation spike entry veto", () => {
  it("keeps a normal entry below 2.2 ATR", () => {
    const bars = rows(21.9);
    assert.equal(is30mEntrySpike(bars, 20), false);
    assert.equal(confirmationTrade(bars, [anchor], [])?.entryT, anchor.confirmedT);
  });
  it("skips 2.2 ATR and larger BUY/SELL entries", () => {
    for (const range of [22, 25, 52]) {
      const bars = rows(range);
      assert.equal(is30mEntrySpike(bars, 20), true);
      assert.equal(confirmationTrade(bars, [anchor], []), null);
      const mirrored = bars.map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c }));
      assert.equal(confirmationTrade(mirrored, [{ ...anchor, kind: "high", price: 105 }], []), null);
    }
  });
  it("does not veto higher or smaller timeframes", () => {
    for (const step of [900000, 2700000, 3600000, 14400000, 86400000]) {
      const bars = rows(52, step);
      const a = { ...anchor, t: 18*step, swingT: 18*step, confirmedT: 20*step };
      assert.equal(is30mEntrySpike(bars, 20), false);
      assert.equal(confirmationTrade(bars, [a], [])?.entryT, a.confirmedT);
    }
  });
  it("future candles cannot dilute the confirming spike", () => {
    const bars = rows(22);
    const extended = [...bars, { ...bars[20]!, t: 21*1800000, h: 1000, l: 1 }];
    assert.equal(is30mEntrySpike(extended, 20), true);
    assert.equal(confirmationTrade(extended, [anchor], []), null);
  });
  it("keeps the previous normal entry when newer anchors are skipped", () => {
    const bars = rows(22);
    const prior = { ...anchor, t: 16*1800000, swingT: 16*1800000, confirmedT: 18*1800000 };
    assert.equal(confirmationTrade(bars, [prior, anchor], [])?.entryT, prior.confirmedT);
  });
  it("the full chart preserves swing evidence but creates no spike entry", () => {
    const base = Array.from({ length: 26 }, (_, i) => ({ t: i*1800000, o: 100, h: i===10 ? 102.5 : 101, l: i===15 ? 96 : 99, c: 100 }));
    const pivot = { t: 26*1800000, o: 100.5, h: 104, l: 99.5, c: 100 };
    const spike = { t: 27*1800000, o: 99.9, h: 100, l: 94, c: 94.5 };
    for (const seq of [[...base, pivot, spike], [...base, pivot, spike].map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c }))]) {
      const bars = seq.map(b => ({ time: b.t/1000, open: b.o, high: b.h, low: b.l, close: b.c, volume: 0 }));
      const result = computeSmcOverlay(bars, bars.at(-1)!.close, null, { strict30m: true, includeTradeHistory: true });
      assert.ok(result.livePivots?.some(p => p.t === pivot.t));
      assert.ok(result.confirmationAnchors?.some(a => a.t === pivot.t));
      assert.equal(result.swingBreak, null);
      assert.deepEqual(result.confirmationTrades, []);
    }
  });
});