import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { replaySwingEntries, lastThirtyDayTrades, type SwingHistoryBar } from "./swing-entry-history";
const b = (t: number, o: number, h: number, l: number, c: number): SwingHistoryBar => ({ t, o, h, l, c });
const buy = () => [b(0, 100, 105, 95, 100), b(1, 98, 103, 90, 98), b(2, 98, 104, 92, 100), b(3, 102, 106, 103, 105)];
describe("causal Candle-2 wick entry and opposite-entry exit", () => {
  it("enters on the first later wick retest close, not Candle 2 or body", () => {
    assert.equal(replaySwingEntries(buy().slice(0, 3), 1).length, 0);
    const [trade] = replaySwingEntries(buy(), 1);
    assert.equal(trade?.entryT, 3); assert.equal(trade?.entry, 105); assert.equal(trade?.sl, 90);
    const bodyOnly = [...buy().slice(0, 3), b(3, 102, 103, 101, 102.5)];
    assert.equal(replaySwingEntries(bodyOnly, 1).length, 0);
  });
  it("keeps trade through a fresh swing; exits only at opposite wick entry", () => {
    const bars = [...buy(), b(4, 105, 110, 104, 108), b(5, 108, 109, 103, 104), b(6, 104, 105, 100, 102)];
    assert.equal(replaySwingEntries(bars.slice(0, 6), 1)[0]?.exitT, undefined);
    const trades = replaySwingEntries(bars, 1);
    assert.equal(trades[0]?.exitT, 6); assert.equal(trades[0]?.exit, 102);
    assert.equal(trades[0]?.exitReason, "Opposite entry");
    assert.equal(trades[1]?.entryT, 6); assert.equal(trades[1]?.side, "SELL"); assert.equal(trades[1]?.sl, 110);
  });
  it("SL wins on a stop-and-opposite-entry candle, gaps exit at open", () => {
    const bars = [...buy(), b(4, 105, 110, 104, 108), b(5, 108, 109, 103, 104), b(6, 85, 105, 80, 102)];
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.exitReason, "SL"); assert.equal(trade?.exit, 85);
  });
  it("does not require a bigger candle 2 or a prior breakout candle", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 98, 103, 90, 98), b(2, 98, 100, 94, 99), b(3, 99, 102, 99, 101)];
    assert.equal(replaySwingEntries(bars, 1)[0]?.entryT, 3);
  });
  it("invalidates a setup if its extreme is broken before entry", () => {
    const bars = [...buy().slice(0, 3), b(3, 95, 106, 89, 105)];
    assert.equal(replaySwingEntries(bars, 1).length, 0);
  });
  it("future candles never change entries already emitted", () => {
    const bars = [...buy(), b(4, 105, 110, 104, 108), b(5, 108, 109, 103, 104), b(6, 104, 105, 100, 102)];
    for (let n = 4; n <= bars.length; n++) {
      const partial = replaySwingEntries(bars.slice(0, n), 1).map(({ t, entryT, side, entry, sl }) => ({ t, entryT, side, entry, sl }));
      const full = replaySwingEntries(bars, 1).filter(t => t.entryT < n).map(({ t, entryT, side, entry, sl }) => ({ t, entryT, side, entry, sl }));
      assert.deepEqual(partial, full);
    }
  });
  it("30-day history keeps an open carry-in but excludes old completed trades", () => {
    const trades = replaySwingEntries(buy(), 1);
    assert.equal(lastThirtyDayTrades(trades, 40 * 86400000).length, 1);
    assert.equal(lastThirtyDayTrades([{ ...trades[0]!, exitT: 4, exit: 100, exitReason: "SL" }], 40 * 86400000).length, 0);
  });
});
