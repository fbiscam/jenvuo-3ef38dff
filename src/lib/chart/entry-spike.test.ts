import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isConfirmationEntrySpike } from "./entry-spike";
import { confirmationTrade } from "./confirmation-trade";
import { computeSmcOverlay } from "./smc-overlay";
import type { ReactionBar } from "./ea-reaction";

const rows = (range: number, step = 1800000): ReactionBar[] => [
  ...Array.from({ length: 20 }, (_, i) => ({ t: i * step, o: 100, h: 105, l: 95, c: 100 })),
  { t: 20 * step, o: 100, h: 100 + range / 2, l: 100 - range / 2, c: 101 },
];
const anchor = { t: 18 * 1800000, price: 95, kind: "low" as const, swingT: 18 * 1800000, confirmedT: 20 * 1800000 };

describe("30M and higher extreme confirmation spike entry veto", () => {
  for (const step of [1800000, 2700000, 3600000, 7200000, 10800000, 14400000, 21600000, 43200000, 86400000]) {
    it(`${step / 60000} minutes vetoes a large 85% body on every market without changing normal Entry/SL`, () => {
      for (const [range, share, blocked] of [[15, 0.85, true], [14.99, 0.99, false], [15, 0.849, false], [15.1, 0.90, true], [15.2, 0.94, true], [15.6, 0.97, true], [19.79, 0.99, true]] as const) {
        const offset = Date.parse('2026-12-29T10:00:00Z') - 21*step;
        const bars = rows(range, step).map(b => ({ ...b, t: b.t + offset }));
        bars[20] = { ...bars[20]!, o: 100-range/2, c: 100-range/2 + range*share };
        assert.equal(isConfirmationEntrySpike(bars, 20), blocked);
        for (const sell of [false, true]) {
          const seq = sell ? bars.map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c })) : bars;
          const a = { t: offset+18*step, swingT: offset+18*step, confirmedT: offset+20*step, price: sell ? 105 : 95, kind: sell ? "high" as const : "low" as const };
          for (const asset of ["XAUUSD", "BTCUSD", "EURUSD"]) {
            const result = confirmationTrade(seq, [a], [], null, 10, true, undefined, asset, true);
            if (blocked) assert.equal(result, null);
            else {
              assert.equal(result?.entry, seq[20]!.c);
              assert.equal(result?.sl, sell ? seq[20]!.h : seq[20]!.l);
            }
          }
        }
      }
    });
  }
  it("large-body entries below 30M stay untouched and future candles cannot change the decision", () => {
    for (const step of [60000, 180000, 300000, 600000, 900000, 1800000]) {
      const bars = rows(18, step);
      bars[20] = { ...bars[20]!, o: 91, c: 108.82 };
      const extended = [...bars, { ...bars[20]!, t: 21*step, h: 1000, l: 1 }];
      assert.equal(isConfirmationEntrySpike(extended, 20), step === 1800000);
    }
  });
  it("the full overlay hides body-vetoed entries and tags, retaining structure across intervals, sides and price scales", () => {
    const base = Array.from({ length: 26 }, (_, i) => ({ t: i*1800000, o: 100, h: i===10 ? 102.5 : 101, l: i===15 ? 96 : 99, c: 100 }));
    const pivot = { t: 26*1800000, o: 100.5, h: 104, l: 99.5, c: 100 };
    for (const step of [1800000, 2700000, 3600000, 7200000, 10800000, 14400000, 21600000, 43200000, 86400000]) {
      for (const [signalAsset, scale] of [["XAUUSD", 30], ["BTCUSD", 900], ["EURUSD", 0.01]] as const) {
        for (const sell of [true, false]) {
          for (const blocked of [true, false]) {
            const reaction = { t: 27*1800000, o: blocked ? 100 : 99, h: 100, l: 95.8, c: 96.01 };
            const seq = [...base, pivot, reaction].map(b => sell ? b : ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c }));
            const offset = Date.parse('2026-12-29T10:00:00Z') - 28*step;
            const bars = seq.map(b => ({ time: (offset+b.t/1800000*step)/1000, open: b.o*scale, high: b.h*scale, low: b.l*scale, close: b.c*scale, volume: 0 }));
            const result = computeSmcOverlay(bars, bars.at(-1)!.close, null, { strict30m: true, includeTradeHistory: true, signalAsset });
            const pivotT = offset+26*step;
            assert.ok(result.livePivots?.some(p => p.t === pivotT));
            assert.equal(result.confirmationAnchors?.some(a => a.t === pivotT), !blocked);
            if (blocked) {
              assert.equal(result.priceAction?.[pivotT], undefined);
              assert.equal(result.swingSweeps?.[pivotT], undefined);
              assert.equal(result.swingWatches?.some(w => w.t === pivotT) ?? false, false);
              assert.equal(result.swingBreak, null);
              assert.deepEqual(result.confirmationTrades, []);
            } else {
              assert.equal(result.swingBreak?.entry, bars.at(-1)!.close);
              assert.equal(result.swingBreak?.sl, sell ? bars.at(-1)!.high : bars.at(-1)!.low);
            }
          }
        }
      }
    }
  });
  it("keeps a normal entry below 2.2 ATR", () => {
    const bars = rows(21.9);
    assert.equal(isConfirmationEntrySpike(bars, 20), false);
    assert.equal(confirmationTrade(bars, [anchor], [])?.entryT, anchor.confirmedT);
  });
  it("skips 2.2 ATR and larger BUY/SELL entries", () => {
    for (const range of [22, 25, 52]) {
      const bars = rows(range);
      assert.equal(isConfirmationEntrySpike(bars, 20), true);
      assert.equal(confirmationTrade(bars, [anchor], []), null);
      const mirrored = bars.map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c }));
      assert.equal(confirmationTrade(mirrored, [{ ...anchor, kind: "high", price: 105 }], []), null);
    }
  });
  it("does not veto timeframes below 30M", () => {
    for (const step of [60000, 180000, 300000, 600000, 900000]) {
      const bars = rows(52, step);
      const a = { ...anchor, t: 18*step, swingT: 18*step, confirmedT: 20*step };
      assert.equal(isConfirmationEntrySpike(bars, 20), false);
      assert.equal(confirmationTrade(bars, [a], [])?.entryT, a.confirmedT);
    }
  });
  for (const step of [1800000, 2700000, 3600000, 7200000, 10800000, 14400000, 21600000, 43200000, 86400000]) {
    it(`${step / 60000} minutes uses the same spike threshold and preserves normal Entry/SL`, () => {
      const a = { ...anchor, t: 18*step, swingT: 18*step, confirmedT: 20*step };
      for (const range of [21.9, 22, 52]) {
        const bars = rows(range, step);
        assert.equal(isConfirmationEntrySpike(bars, 20), range >= 22);
        for (const sell of [false, true]) {
          const seq = sell ? bars.map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c })) : bars;
          const evidence = sell ? { ...a, kind: "high" as const, price: 105 } : a;
          const result = confirmationTrade(seq, [evidence], [], null, 10, true, undefined, undefined, true);
          if (range >= 22) assert.equal(result, null);
          else {
            assert.equal(result?.entryT, a.confirmedT);
            assert.equal(result?.entry, seq[20]!.c);
            assert.equal(result?.sl, sell ? seq[20]!.h : seq[20]!.l);
          }
        }
      }
    });
  }
  it("a normal confirming candle keeps its badge and the same Entry/SL on Gold, BTC and EUR/USD", () => {
    const base = Array.from({ length: 26 }, (_, i) => ({ t: i*1800000, o: 100, h: i===10 ? 102.5 : 101, l: i===15 ? 96 : 99, c: 100 }));
    const pivot = { t: 26*1800000, o: 100.5, h: 104, l: 99.5, c: 100 };
    const normal = { t: 27*1800000, o: 99.9, h: 100, l: 97, c: 97.3 };
    const bars = [...base, pivot, normal].map(b => ({ time: b.t/1000, open: b.o, high: b.h, low: b.l, close: b.c, volume: 0 }));
    const results = ["XAUUSD", "BTCUSD", "EURUSD"].map(signalAsset => computeSmcOverlay(bars, bars.at(-1)!.close, null, { strict30m: true, signalAsset, decisionTime: 40*1800000 }));
    for (const r of results) {
      assert.ok(r.confirmationAnchors?.some(a => a.t === pivot.t));
      assert.equal(r.swingBreak?.side, "SELL");
      assert.equal(r.swingBreak?.entry, normal.c);
      assert.equal(r.swingBreak?.sl, normal.h);
      assert.deepEqual(r.swingBreak, results[0]!.swingBreak);
    }
  });
  it("a quiet stretch right before the candle does not hide a spike measured against smoothed ATR", () => {
    // 60 candles of range 10, then 14 of range 6: smoothed ATR stays near 7.4,
    // so a 17-point candle (2.3x) is skipped although the last 14 alone average 6.
    const bars: ReactionBar[] = [
      ...Array.from({ length: 60 }, (_, i) => ({ t: i * 1800000, o: 100, h: 105, l: 95, c: 100 })),
      ...Array.from({ length: 14 }, (_, i) => ({ t: (60 + i) * 1800000, o: 100, h: 103, l: 97, c: 100 })),
    ];
    const at = (range: number) => [...bars, { t: 74 * 1800000, o: 100, h: 100 + range / 2, l: 100 - range / 2, c: 101 }];
    assert.equal(isConfirmationEntrySpike(at(17), 74), true);
    assert.equal(isConfirmationEntrySpike(at(15), 74), false);
  });
  it("future candles cannot dilute the confirming spike", () => {
    const bars = rows(22);
    const extended = [...bars, { ...bars[20]!, t: 21*1800000, h: 1000, l: 1 }];
    assert.equal(isConfirmationEntrySpike(extended, 20), true);
    assert.equal(confirmationTrade(extended, [anchor], []), null);
  });
  it("keeps the previous normal entry when newer anchors are skipped", () => {
    const bars = rows(22);
    const prior = { ...anchor, t: 16*1800000, swingT: 16*1800000, confirmedT: 18*1800000 };
    assert.equal(confirmationTrade(bars, [prior, anchor], [])?.entryT, prior.confirmedT);
  });
  it("the full chart keeps the High/Low label but shows no spike entry or PA/Sweep badge on any market", () => {
    const base = Array.from({ length: 26 }, (_, i) => ({ t: i*1800000, o: 100, h: i===10 ? 102.5 : 101, l: i===15 ? 96 : 99, c: 100 }));
    const pivot = { t: 26*1800000, o: 100.5, h: 104, l: 99.5, c: 100 };
    const spike = { t: 27*1800000, o: 99.9, h: 100, l: 94, c: 94.5 };
    for (const step of [1800000, 2700000, 3600000, 7200000, 10800000, 14400000, 21600000, 43200000, 86400000]) {
    for (const seq of [[...base, pivot, spike], [...base, pivot, spike].map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c }))]) {
      const bars = seq.map(b => ({ time: b.t/1800000*step/1000, open: b.o, high: b.h, low: b.l, close: b.c, volume: 0 }));
      const pivotT = pivot.t/1800000*step;
      for (const signalAsset of [undefined, "XAUUSD", "BTCUSD", "EURUSD"]) {
        const result = computeSmcOverlay(bars, bars.at(-1)!.close, null, { strict30m: true, includeTradeHistory: true, ...(signalAsset ? { signalAsset } : {}) });
        assert.ok(result.livePivots?.some(p => p.t === pivotT));
        assert.equal(result.confirmationAnchors?.some(a => a.t === pivotT), false);
        assert.equal(result.priceAction?.[pivotT], undefined);
        assert.equal(result.swingSweeps?.[pivotT], undefined);
        assert.equal(result.swingWatches?.some(w => w.t === pivotT) ?? false, false);
        assert.equal(result.swingBreak, null);
        assert.deepEqual(result.confirmationTrades, []);
      }
    }
    }
  });
});