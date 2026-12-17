import { visibleLiveSwings } from "./live-swings";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SWING_LEFT_BARS, replaySwingEntries, lastThirtyDayTrades, swingLevelsVisible, type SwingHistoryBar } from "./swing-entry-history";
const b = (t: number, o: number, h: number, l: number, c: number): SwingHistoryBar => ({ t, o, h, l, c });
const buy = () => [b(0, 100, 105, 95, 100), b(1, 98, 103, 90, 98), b(2, 98, 104, 92, 100), b(3, 104, 110, 93, 105)];
describe("causal Candle-2 wick entry and opposite-entry exit", () => {
  const confirmedSell = () => {
    const bars = Array.from({ length: 54 }, (_, t) => b(t, 100, 101, 99, 100));
    bars[10] = b(10, 106.5, 107, 106, 106.5);
    bars[23] = b(23, 100, 101, 80, 100);
    bars[36] = b(36, 104, 108, 102, 105);
    bars[37] = b(37, 104, 104.5, 102.5, 103);
    bars[38] = b(38, 103, 104, 102, 102.5);
    bars[39] = b(39, 102.5, 107, 100, 101.5);
    bars[43] = b(43, 98, 99, 95, 98);
    return bars;
  };
  it("uses the ten-candle base with unchanged retest entry and pullback SL", () => {
    assert.equal(SWING_LEFT_BARS, 10);
    const [trade] = replaySwingEntries(confirmedSell().slice(0, 43));
    assert.equal(trade?.entryT, 39); assert.equal(trade?.entry, 101.5);
    assert.equal(trade?.sl, 107); assert.equal(trade?.exitT, undefined);
    assert.ok(trade && swingLevelsVisible(trade));
  });
  it("SELL waits nine closed right bars, then exits when the tenth confirms the HL", () => {
    const bars = confirmedSell();
    const [waiting] = replaySwingEntries(bars.slice(0, 53));
    assert.equal(waiting?.exitT, undefined);
    const shown = visibleLiveSwings(bars, null);
    assert.ok(shown.confirmed.some(p => p.t === 43 && p.label === "HL" && p.confirmedIndex === 53));
    const [trade] = replaySwingEntries(bars);
    assert.equal(trade?.exitT, 53); assert.equal(trade?.exit, 100);
    assert.equal(trade?.exitReason, "Fresh swing");
    assert.equal(trade?.entry, 101.5); assert.equal(trade?.sl, 107);
    assert.ok(trade && !swingLevelsVisible(trade));
  });
  it("BUY mirrors: the tenth closed right bar confirms the LH and exits without backdating", () => {
    const bars = confirmedSell().map(row => b(row.t, 200 - row.o, 200 - row.l, 200 - row.h, 200 - row.c));
    assert.equal(replaySwingEntries(bars.slice(0, 53))[0]?.exitT, undefined);
    const [trade] = replaySwingEntries(bars);
    assert.equal(trade?.side, "BUY"); assert.equal(trade?.entry, 98.5);
    assert.equal(trade?.sl, 93); assert.equal(trade?.exitT, 53);
    assert.equal(trade?.exitReason, "Fresh swing");
    assert.ok(visibleLiveSwings(bars, null).confirmed.some(p => p.t === 43 && p.label === "LH"));
  });
  it("a forming tenth candle never confirms a label or exits a SELL or BUY", () => {
    for (const bars of [confirmedSell(), confirmedSell().map(row => b(row.t, 200 - row.o, 200 - row.l, 200 - row.h, 200 - row.c))]) {
      const [trade] = replaySwingEntries(bars.slice(0, 53), undefined, bars[53]!);
      assert.equal(trade?.exitT, undefined); assert.equal(trade?.exitOnForming, undefined);
      assert.ok(trade && swingLevelsVisible(trade));
      assert.equal(visibleLiveSwings(bars.slice(0, 53), bars[53]!).live.length, 0);
    }
  });
  it("hides exited levels and restores them only for a new qualifying entry", () => {
    const bars = confirmedSell();
    bars.push(b(54, 100, 108, 97, 103));
    const trades = replaySwingEntries(bars);
    assert.equal(trades[0]?.exitT, 53);
    assert.ok(trades[0] && !swingLevelsVisible(trades[0]));
    const next = trades.at(-1);
    assert.equal(next?.side, "BUY"); assert.equal(next?.entryT, 54);
    assert.equal(next?.entry, 103); assert.equal(next?.sl, 97);
    assert.ok(next && swingLevelsVisible(next));
  });
  it("hides levels after a closed stop too", () => {
    const [trade] = replaySwingEntries([...buy(), b(4, 85, 120, 80, 102)], 1);
    assert.ok(trade); assert.equal(swingLevelsVisible(trade), false);
  });
  it("enters on the first later wick retest close, not Candle 2 or body", () => {
    assert.equal(replaySwingEntries(buy().slice(0, 3), 1).length, 0);
    const [trade] = replaySwingEntries(buy(), 1);
    assert.equal(trade?.entryT, 3); assert.equal(trade?.entry, 105); assert.equal(trade?.sl, 92);
    const bodyOnly = [...buy().slice(0, 3), b(3, 102, 103, 101, 102.5)];
    assert.equal(replaySwingEntries(bodyOnly, 1).length, 0);
  });
  it("a forming candle without a new opposite label never creates an exit or entry", () => {
    const [trade] = replaySwingEntries(buy(), 1, b(4, 105, 109, 100, 104));
    assert.equal(trade?.exitT, undefined);
    assert.equal(replaySwingEntries(buy().slice(0, 3), 1, buy()[3]!).length, 0);
  });
  it("a candle that is not a fresh opposite swing keeps the trade open", () => {
    const [trade] = replaySwingEntries([...buy(), b(4, 105, 109, 100, 104)], 1);
    assert.equal(trade?.exitT, undefined);
  });
  it("SL wins on a stop-and-opposite-entry candle, gaps exit at open", () => {
    const bars = [...buy(), b(4, 85, 120, 80, 102)];
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.exitReason, "SL"); assert.equal(trade?.exit, 85);
  });
  it("does not require a bigger candle 2 or a prior breakout candle", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 98, 103, 90, 98), b(2, 98, 100, 94, 99), b(3, 99, 108, 94, 101)];
    assert.equal(replaySwingEntries(bars, 1)[0]?.entryT, 3);
  });
  it("invalidates a setup if its extreme is broken before entry", () => {
    const bars = [...buy().slice(0, 3), b(3, 95, 106, 89, 105)];
    assert.equal(replaySwingEntries(bars, 1).length, 0);
  });
  it("keeps the original high and Candle-2 low through a weaker rolling high", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 110, 120, 100, 115),
      b(2, 110, 115, 105, 112), b(3, 112, 118, 106, 116),
      b(4, 116, 117, 106, 108), b(5, 108, 119, 98, 104)];
    assert.equal(replaySwingEntries(bars.slice(0, 5), 1).length, 0);
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.side, "SELL"); assert.equal(trade?.t, 1);
    assert.equal(trade?.entryT, 5); assert.equal(trade?.sl, 119);
  });
  it("keeps the original low and Candle-2 high through a weaker rolling low", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 95, 100, 80, 85),
      b(2, 90, 95, 85, 92), b(3, 92, 94, 82, 84),
      b(4, 84, 94, 83, 90), b(5, 90, 110, 88, 96)];
    assert.equal(replaySwingEntries(bars.slice(0, 5), 1).length, 0);
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.side, "BUY"); assert.equal(trade?.t, 1);
    assert.equal(trade?.entryT, 5); assert.equal(trade?.sl, 82);
  });
  it("SELL requires the Candle-2 lower wick touch and a close below it, not its body", () => {
    const seed = [b(0, 100, 105, 95, 100), b(1, 110, 120, 100, 115), b(2, 110, 115, 105, 112)];
    assert.equal(replaySwingEntries(seed, 1).length, 0);
    assert.equal(replaySwingEntries([...seed, b(3, 110, 114, 104, 108)], 1).length, 0);
    const [trade] = replaySwingEntries([...seed, b(3, 107, 119, 98, 104)], 1);
    assert.equal(trade?.entryT, 3); assert.equal(trade?.entry, 104);
    assert.equal(trade?.sl, 119);
  });
  it("does not enter when price gaps beyond the reference without touching it", () => {
    assert.equal(replaySwingEntries([...buy().slice(0, 3), b(3, 106, 109, 105, 108)], 1).length, 0);
  });
  it("allows a late wick retest without a seven-right-candle confirmation gate", () => {
    const bars = [...buy().slice(0, 3)];
    for (let t = 3; t < 20; t++) bars.push(b(t, 101, 103, 99, 102));
    bars.push(b(20, 104, 118, 104, 107));
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.t, 1); assert.equal(trade?.entryT, 20);
  });
  it("rejects a retest range equal to either reference and waits for a larger candle", () => {
    const seed = buy().slice(0, 3); // C1 range 13, C2 range 12
    for (const h of [106, 107]) { // range 12 or 13, both must fail
      assert.equal(replaySwingEntries([...seed, b(3, 104, h, 94, 105)], 1).length, 0);
    }
    const c2Larger = [b(0, 100, 105, 95, 100), b(1, 98, 103, 90, 98), b(2, 98, 110, 92, 100)];
    assert.equal(replaySwingEntries([...c2Larger, b(3, 110, 112, 95, 111)], 1).length, 0);
    assert.equal(replaySwingEntries([...c2Larger, b(3, 110, 113, 95, 111)], 1).length, 0);
    assert.equal(replaySwingEntries([...c2Larger, b(3, 110, 114, 95, 111)], 1)[0]?.entryT, 3);
  });
  it("any candle 3 through 7 or later can qualify after smaller crossing candles", () => {
    for (const entryT of [3, 4, 5, 6, 7, 20]) {
      const bars = buy().slice(0, 3);
      for (let t = 3; t < entryT; t++) bars.push(b(t, 104, 106, 103, 105));
      bars.push(b(entryT, 104, 118, 104, 107));
      const [trade] = replaySwingEntries(bars, 1);
      assert.equal(trade?.entryT, entryT); assert.equal(trade?.t, 1); assert.equal(trade?.sl, 92);
    }
  });
  it("SELL also waits through smaller crossings and uses full wicks, not body size", () => {
    const seed = [b(0, 100, 105, 95, 100), b(1, 110, 120, 100, 115), b(2, 110, 115, 105, 112)];
    const small = b(3, 107, 110, 102, 104);
    assert.equal(replaySwingEntries([...seed, small], 1).length, 0);
    const equal = b(4, 105, 119, 99, 104);
    assert.equal(replaySwingEntries([...seed, small, equal], 1).length, 0);
    const [trade] = replaySwingEntries([...seed, small, equal, b(5, 105, 119, 98, 104)], 1);
    assert.equal(trade?.entryT, 5); assert.equal(trade?.sl, 119); assert.equal(trade?.side, "SELL");
  });
  it("BUY freezes the lowest post-pivot wick through entry, excluding Candle 1", () => {
    const bars = buy();
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.entry, 105);
    assert.equal(trade?.sl, 92); // pivot 90 is excluded; Candle 2 low 92 wins over entry low 93
    const extended = replaySwingEntries([...bars, b(4, 105, 109, 94, 106)], 1);
    assert.equal(extended[0]?.sl, 92);
    assert.equal(extended[0]?.exitT, undefined);
    const stopped = replaySwingEntries([...bars, b(4, 105, 109, 92, 106)], 1);
    assert.equal(stopped[0]?.exitReason, "SL");
    assert.equal(stopped[0]?.exit, 92);
  });
  it("SELL freezes the highest post-pivot wick through entry, excluding Candle 1", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 110, 120, 100, 115),
      b(2, 110, 115, 105, 112), b(3, 107, 119, 98, 104)];
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.entry, 104);
    assert.equal(trade?.sl, 119); // pivot 120, Candle 2 high 115, body high 107
    const extended = replaySwingEntries([...bars, b(4, 104, 118, 99, 103)], 1);
    assert.equal(extended[0]?.sl, 119);
    assert.equal(extended[0]?.exitT, undefined);
    const stopped = replaySwingEntries([...bars, b(4, 104, 119, 99, 103)], 1);
    assert.equal(stopped[0]?.exitReason, "SL");
    assert.equal(stopped[0]?.exit, 119);
  });
  it("future candles never change entries already emitted", () => {
    const bars = [...buy(), b(4, 105, 120, 104, 108), b(5, 108, 119, 103, 104), b(6, 104, 119, 99, 102)];
    for (let n = 4; n <= bars.length; n++) {
      const partial = replaySwingEntries(bars.slice(0, n), 1).map(({ t, entryT, side, entry, sl }) => ({ t, entryT, side, entry, sl }));
      const full = replaySwingEntries(bars, 1).filter(t => t.entryT < n).map(({ t, entryT, side, entry, sl }) => ({ t, entryT, side, entry, sl }));
      assert.deepEqual(partial, full);
    }
  });
  it("BUY uses an intervening pullback low, not Candle 1 or the entry candle", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 95, 100, 80, 85),
      b(2, 90, 95, 85, 92), b(3, 92, 94, 82, 84),
      b(4, 84, 94, 83, 90), b(5, 90, 110, 88, 96)];
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.entry, 96);
    assert.equal(trade?.sl, 82); // C1 80, entry low 88: neither is SL
    assert.equal(replaySwingEntries([...bars, b(6, 95, 98, 83, 94)], 1)[0]?.sl, 82);
  });
  it("SELL uses an intervening pullback high, not Candle 1 or the entry candle", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 110, 120, 100, 115),
      b(2, 110, 115, 105, 112), b(3, 112, 119.5, 106, 116),
      b(4, 116, 117, 106, 108), b(5, 108, 119, 98, 104)];
    const [trade] = replaySwingEntries(bars, 1);
    assert.equal(trade?.entry, 104);
    assert.equal(trade?.sl, 119.5); // C1 120, entry high 119: neither is SL
    assert.equal(replaySwingEntries([...bars, b(6, 104, 119.8, 100, 103)], 1)[0]?.exit, 119.5);
  });
  it("30-day history keeps an open carry-in but excludes old completed trades", () => {
    const trades = replaySwingEntries(buy(), 1);
    assert.equal(lastThirtyDayTrades(trades, 40 * 86400000).length, 1);
    assert.equal(lastThirtyDayTrades([{ ...trades[0]!, exitT: 4, exit: 100, exitReason: "SL" }], 40 * 86400000).length, 0);
  });
});
