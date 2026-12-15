import { visibleLiveSwings } from "./live-swings";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SWING_LEFT_BARS, replaySwingEntries, lastThirtyDayTrades, swingLevelsVisible, type SwingHistoryBar } from "./swing-entry-history";
const b = (t: number, o: number, h: number, l: number, c: number): SwingHistoryBar => ({ t, o, h, l, c });
const buy = () => [b(0, 100, 105, 95, 100), b(1, 98, 103, 90, 98), b(2, 98, 104, 92, 100), b(3, 104, 110, 93, 105)];
describe("causal Candle-2 wick entry and opposite-entry exit", () => {
  it("uses the ten-candle base by default with unchanged retest entry, pullback SL and forming exit", () => {
    assert.equal(SWING_LEFT_BARS, 10);
    const padding = Array.from({ length: 10 }, (_, t) => b(t, 100, 105, 95, 100));
    const bars = [...padding, ...buy().slice(1).map((row, index) => ({ ...row, t: 10 + index }))];
    const [open] = replaySwingEntries(bars);
    assert.equal(open?.entryT, 12);
    assert.equal(open?.entry, 105);
    assert.equal(open?.sl, 92);
    assert.ok(open && swingLevelsVisible(open));
    const [exited] = replaySwingEntries(bars, undefined, b(13, 105, 120, 104, 108));
    assert.equal(exited?.exitT, 13);
    assert.equal(exited?.exitReason, "Fresh swing");
    assert.equal(exited?.entry, 105);
    assert.equal(exited?.sl, 92);
    assert.ok(exited && !swingLevelsVisible(exited));
  });
  it("hides Entry/SL immediately on a forming exit and restores only a new entry", () => {
    const [open] = replaySwingEntries(buy(), 1);
    assert.ok(open); assert.equal(swingLevelsVisible(open), true);
    const [exited] = replaySwingEntries(buy(), 1, b(4, 105, 120, 104, 108));
    assert.ok(exited); assert.equal(swingLevelsVisible(exited), false);
    const trades = replaySwingEntries([...buy(), b(4, 105, 120, 104, 108), b(5, 108, 119, 103, 104), b(6, 104, 119, 99, 102)], 1);
    const next = trades.at(-1);
    assert.ok(next); assert.equal(next.side, "SELL"); assert.equal(next.entryT, 6);
    assert.equal(swingLevelsVisible(next), true);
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
  it("BUY exits at the close of the first fresh high after the entry candle", () => {
    // The entry candle is itself a fresh high: it never exits its own trade.
    assert.equal(replaySwingEntries(buy(), 1)[0]?.exitT, undefined);
    const bars = [...buy(), b(4, 105, 120, 104, 108), b(5, 108, 119, 103, 104), b(6, 104, 119, 99, 102)];
    const trades = replaySwingEntries(bars, 1);
    assert.equal(trades[0]?.exitT, 4); assert.equal(trades[0]?.exit, 108);
    assert.equal(trades[0]?.exitReason, "Fresh swing");
    assert.equal(trades[0]?.entry, 105); assert.equal(trades[0]?.sl, 92);
    assert.equal(trades[1]?.entryT, 6); assert.equal(trades[1]?.side, "SELL"); assert.equal(trades[1]?.sl, 119);
  });
  it("SELL exits at the close of the first fresh low after the entry candle", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 102, 110, 97, 102), b(2, 102, 108, 96, 100), b(3, 96, 107, 90, 95)];
    const [open] = replaySwingEntries(bars, 1);
    assert.equal(open?.side, "SELL"); assert.equal(open?.entry, 95); assert.equal(open?.sl, 108);
    assert.equal(open?.exitT, undefined);
    const [trade] = replaySwingEntries([...bars, b(4, 95, 96, 85, 88)], 1);
    assert.equal(trade?.exitT, 4); assert.equal(trade?.exit, 88); assert.equal(trade?.exitReason, "Fresh swing");
  });
  it("BUY exits on a forming high at the same instant its label appears, with unchanged Entry/SL", () => {
    const forming = b(4, 105, 120, 104, 108);
    const labels = visibleLiveSwings(buy(), forming, 1).live;
    assert.ok(labels.some(p => p.kind === "high" && p.t === 4));
    const [trade] = replaySwingEntries(buy(), 1, forming);
    assert.equal(trade?.exitT, 4); assert.equal(trade?.exit, 108);
    assert.equal(trade?.exitOnForming, true); assert.equal(trade?.exitReason, "Fresh swing");
    assert.equal(trade?.entry, 105); assert.equal(trade?.sl, 92);
  });
  it("SELL exits on the first forming low label, not after the candle closes", () => {
    const bars = [b(0, 100, 105, 95, 100), b(1, 102, 110, 97, 102), b(2, 102, 108, 96, 100), b(3, 96, 107, 90, 95)];
    const forming = b(4, 95, 96, 85, 88);
    assert.ok(visibleLiveSwings(bars, forming, 1).live.some(p => p.kind === "low" && p.t === 4));
    const [trade] = replaySwingEntries(bars, 1, forming);
    assert.equal(trade?.exitT, 4); assert.equal(trade?.exit, 88); assert.equal(trade?.exitOnForming, true);
    assert.equal(trade?.entry, 95); assert.equal(trade?.sl, 108);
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
