import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { compute30mConfirmations } from "./confirmation-30m";
import { evaluateEaReaction, type ReactionBar } from "./ea-reaction";
import { computeSmcOverlay } from "./smc-overlay";
import { computeEarlySwingWatches } from "./early-swing-watch";
import { STRICT_SWING_CONFIRMATION_SECONDS, withoutSwingTrade } from "./swing-strategy-policy";

const b = (t: number, o: number, h: number, l: number, c: number): ReactionBar => ({ t: t * 3600000, o, h, l, c });
const base = Array.from({ length: 26 }, (_, i) => i === 15 ? b(i, 100, 101, 96, 100) : i === 10 ? b(i, 100, 102.5, 99, 100) : b(i, 100, 101, 99, 100));
const swing = b(26, 100.5, 104, 99.5, 100);
const pause = b(27, 100, 100.5, 99.5, 99.9);
const move = b(28, 99.9, 100, 97, 97.5);
const mirror = (bars: ReactionBar[]) => bars.map(x => ({ ...x, o: 200 - x.o, h: 200 - x.l, l: 200 - x.h, c: 200 - x.c }));

describe("strict hourly confirmation evidence (30M noise filter tested separately)", () => {
  it("replaces Watch with confirmed next-candle tags before the ten-fractal lock", () => {
    const bars = [...base, swing, pause, move];
    for (const seq of [bars, mirror(bars)]) {
      const watch = computeEarlySwingWatches(seq, null);
      assert.equal(watch.length, 1);
      assert.equal(watch[0]?.t, swing.t);
      assert.equal(watch[0]?.pa, true);
      assert.equal(watch[0]?.sweep, true);
    }
    const closed = bars.map(x => ({ time: x.t / 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
    const normal = computeSmcOverlay(closed, move.c, null);
    const strict = computeSmcOverlay(closed, move.c, null, { strict30m: true });
    assert.equal(strict.swingWatches?.length, 0);
    assert.equal(strict.confirmationAnchors?.length, 1);
    assert.ok(strict.livePivots?.some(p => p.t === swing.t));
    assert.equal(normal.swingBreak, null);
    assert.equal(strict.swingBreak?.entry, 97.5);
    assert.equal(strict.swingBreak?.sl, 100);
    assert.equal(strict.swingBreak?.entryT, move.t);
  });
  it("does not use forming reaction candles for Watch", () => {
    assert.deepEqual(computeEarlySwingWatches([...base, swing, pause], move), []);
  });
  it("cancels a Watch when the original wick is retaken, closed or forming", () => {
    const bars = [...base, swing, pause, move];
    const retake = b(29, 99, 104, 98, 99);
    assert.deepEqual(computeEarlySwingWatches(bars, retake), []);
    assert.deepEqual(computeEarlySwingWatches([...bars, retake], null), []);
    assert.deepEqual(computeEarlySwingWatches(mirror(bars), mirror([retake])[0] ?? null), []);
  });
  it("replaces Watch with ordinary confirmed evidence at ten closed right candles", () => {
    const tail = Array.from({ length: 8 }, (_, i) => b(29 + i, 99, 100, 98, 99));
    const before = [...base, swing, pause, move, ...tail.slice(0, 7)];
    assert.equal(computeEarlySwingWatches(before, tail[7] ?? null).length, 1);
    assert.deepEqual(computeEarlySwingWatches([...before, ...tail.slice(7)], null), []);
  });
  it("waits for a closed first or second reaction, anchored to the pivot with actual confirmation time", () => {
    assert.equal(compute30mConfirmations([...base, swing]).anchors.length, 0);
    assert.equal(compute30mConfirmations([...base, swing, pause]).anchors.length, 0);
    const result = compute30mConfirmations([...base, swing, pause, move]);
    assert.equal(result.anchors.length, 1);
    assert.equal(result.anchors[0]?.t, swing.t);
    assert.equal(result.anchors[0]?.swingT, swing.t);
    assert.equal(result.swingSweeps[swing.t]?.strong, true);
    assert.equal(result.priceAction[swing.t]?.reacted, true);
  });
  it("confirms on first closed candle and mirrors both high and low", () => {
    for (const bars of [[...base, swing, { ...move, t: pause.t }], mirror([...base, swing, { ...move, t: pause.t }])]) {
      const result = compute30mConfirmations(bars);
      assert.equal(result.anchors.length, 1);
      assert.equal(result.anchors[0]?.confirmedT, pause.t);
      assert.equal(Object.values(result.priceAction)[0]?.reactionBars, 1);
    }
  });
  it("rejects original-wick retakes in either direction", () => {
    const bars = [...base, swing, pause, { ...move, h: swing.h }];
    assert.equal(compute30mConfirmations(bars).anchors.length, 0);
    assert.equal(compute30mConfirmations(mirror(bars)).anchors.length, 0);
  });
  it("does not revive expired setups with a third reaction", () => {
    const bars = [...base, swing, pause, { ...pause, t: move.t }, { ...move, t: move.t + 3600000 }];
    assert.equal(compute30mConfirmations(bars).anchors.length, 0);
  });
  it("rejects weak bodies and balanced candles", () => {
    const bars = [...base, swing, b(27, 100, 101, 98, 99.9), b(28, 99.9, 101, 98, 99.8)];
    assert.equal(compute30mConfirmations(bars).anchors.length, 0);
  });
  it("requires a 1.2 ATR leg from a preceding opposite extreme", () => {
    const bars = [...base.map(x => ({ ...x, h: 104, l: 96 })), swing, pause, move];
    assert.equal(compute30mConfirmations(bars).anchors.length, 0);
  });
  it("does not turn a weak sweep into a strong sweep", () => {
    const result = evaluateEaReaction([...base, b(26, 102.6, 103, 100, 100.8), pause, move], 26, "high", true);
    assert.equal(result.sweep, 0);
  });
  it("freezes first qualifying evidence against later reversal", () => {
    const bars = [...base, swing, { ...move, t: pause.t }];
    const first = compute30mConfirmations(bars);
    const later = compute30mConfirmations([...bars, b(28, 97.5, 105, 97, 104)]);
    assert.deepEqual(later.anchors.filter(x => x.swingT === swing.t), first.anchors);
  });
  it("never uses forming candles and leaves the 15M replay unchanged", () => {
    const closed = [...base, swing, pause].map(x => ({ time: x.t / 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
    const forming = { time: move.t / 1000, open: move.o, high: move.h, low: move.l, close: move.c, volume: 0 };
    const before = computeSmcOverlay(closed, move.c, forming);
    const strict = computeSmcOverlay(closed, move.c, forming, { strict30m: true });
    assert.deepEqual(strict.confirmationAnchors, []);
    assert.deepEqual(strict.swingBreak, before.swingBreak);
    const after = computeSmcOverlay([...closed, forming], move.c, null, { strict30m: true });
    assert.equal(after.confirmationAnchors?.length, 1);
    const tail = Array.from({ length: 8 }, (_, i) => ({ ...forming, time: forming.time + (i + 1) * 1800, open: 99, high: 100, low: 98, close: 99 }));
    const locked = computeSmcOverlay([...closed, forming, ...tail], 99, null, { strict30m: true });
    assert.equal(locked.confirmationAnchors?.length, 1);
    const anchor = locked.confirmationAnchors?.[0];
    assert.equal(anchor?.t, swing.t);
    assert.equal(anchor?.price, swing.h);
    assert.equal(anchor?.confirmedT, move.t);
    assert.ok(locked.pivots.some(p => p.t === anchor?.t && p.price === anchor?.price));
    assert.equal(before.confirmationAnchors, undefined);
  });
});

describe("early displayed swing evidence", () => {
  it("shows strict PA/Sweep at the pivot on its first closed reaction, mirrored BUY/SELL", () => {
    const first = [...base, swing, { ...move, t: pause.t }];
    for (const seq of [first, mirror(first)]) {
      const rows = seq.map(x => ({ time: x.t / 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
      const result = computeSmcOverlay(rows, seq.at(-1)!.c, null, { strict30m: true });
      assert.ok(result.livePivots?.some(p => p.t === swing.t));
      assert.equal(result.confirmationAnchors?.find(a => a.t === swing.t)?.confirmedT, pause.t);
      assert.ok(result.priceAction?.[swing.t]?.reacted);
      assert.ok(result.swingSweeps?.[swing.t]?.strong);
      assert.ok(!result.swingWatches?.some(w => w.t === swing.t));
      const pending = computeSmcOverlay(rows.slice(0, -1), seq.at(-1)!.c, rows.at(-1)!, { strict30m: true });
      assert.ok(!pending.confirmationAnchors?.some(a => a.t === swing.t));
    }
  });

  it("a local LH and mirrored HL can confirm PA without falsely claiming liquidity was swept", () => {
    const bars = [...base, swing, pause, move, b(29, 98, 99, 97, 98)];
    bars[20] = b(20, 100, 112, 99, 100);
    bars[23] = b(23, 100, 101, 96, 100);
    for (const seq of [bars, mirror(bars)]) {
      const high = seq === bars;
      const points = [
        { t: seq[20]!.t, price: high ? 112 : 88, kind: high ? "high" as const : "low" as const },
        { t: seq[23]!.t, price: high ? 96 : 104, kind: high ? "low" as const : "high" as const },
        { t: seq[26]!.t, price: high ? 104 : 96, kind: high ? "high" as const : "low" as const },
      ];
      const evidence = compute30mConfirmations(seq, true, points);
      assert.ok(evidence.priceAction[swing.t]?.reacted);
      assert.equal(evidence.anchors.find(p => p.t === swing.t)?.confirmedT, move.t);
      assert.equal(evidence.swingSweeps[swing.t], undefined);
      assert.equal(compute30mConfirmations(seq).priceAction[swing.t], undefined);
      assert.equal(compute30mConfirmations(seq.slice(0, 28), true, points).priceAction[swing.t], undefined);
      const rows = seq.map(x => ({ time: x.t / 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
      const overlay = computeSmcOverlay(rows, seq.at(-1)!.c, null, { strict30m: true });
      assert.ok(overlay.livePivots?.some(p => p.t === swing.t && p.label === (high ? "LH" : "HL")));
      assert.ok(overlay.priceAction?.[swing.t]?.reacted);
      assert.equal(overlay.swingSweeps?.[swing.t], undefined);

    }
  });
  it("the full hourly overlay draws qualified tags before ten right candles, at the early wick", () => {
    const rows = [...base, swing, pause, move, b(29, 98, 99, 97, 98)].map(x => ({ time: x.t / 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
    const result = computeSmcOverlay(rows, move.c, null, { strict30m: true });
    assert.ok(result.livePivots?.some(p => p.t === swing.t && p.price === swing.h && p.confirmIn > 0));
    assert.equal(result.confirmationAnchors?.[0]?.t, swing.t);
    assert.equal(result.confirmationAnchors?.[0]?.price, swing.h);
    assert.ok(result.swingSweeps?.[swing.t]?.strong);
    assert.ok(result.priceAction?.[swing.t]?.reacted);
  });
});

describe("strict owner-selected timeframe confirmation", () => {
  for (const [name, seconds] of [ ["45M", 2700], ["1H", 3600], ["4H", 14400]] as const) {
    it(`${name}: confirms strong mirrored evidence on the next closed candle, never forming`, () => {
      for (const seq of [[...base, swing, { ...move, t: pause.t }], mirror([...base, swing, { ...move, t: pause.t }])]) {
        const rows = seq.map((x, i) => ({ time: 1700000000 + i * seconds, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
        const last = rows.at(-1)!;
        const strict = STRICT_SWING_CONFIRMATION_SECONDS.has(seconds);
        assert.equal(strict, true);
        const pending = computeSmcOverlay(rows.slice(0, -1), last.close, last, { strict30m: strict });
        assert.equal(pending.confirmationAnchors?.length, 0);
        const result = computeSmcOverlay(rows, last.close, null, { strict30m: strict });
        assert.equal(result.confirmationAnchors?.length, 1);
        assert.equal(result.confirmationAnchors?.[0]?.confirmedT, last.time * 1000);
        assert.ok(result.priceAction?.[rows[26]!.time * 1000]?.reacted);
        assert.ok(result.swingSweeps?.[rows[26]!.time * 1000]?.strong);
        const visible = withoutSwingTrade({ swingBreak: true, swingPlan: true, earlyEntry: true });
        assert.equal(visible.swingBreak, false);
      }
    });
    it(`${name}: waits for second closed reaction; rejects weak, retaken and expired evidence`, () => {
      const variants = [
        { sequence: [...base, swing, pause, move], count: 1 },
        { sequence: [...base, swing, pause, { ...pause, t: move.t }], count: 0 },
        { sequence: [...base, swing, pause, { ...move, h: swing.h }], count: 0 },
        { sequence: [...base, swing, pause, { ...pause, t: move.t }, { ...move, t: move.t + 3600000 }], count: 0 },
      ];
      for (const { sequence, count } of variants) {
        for (const seq of [sequence, mirror(sequence)]) {
          const rows = seq.map((x, i) => ({ time: 1700000000 + i * seconds, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 }));
          const result = computeSmcOverlay(rows, rows.at(-1)!.close, null, { strict30m: STRICT_SWING_CONFIRMATION_SECONDS.has(seconds) });
          assert.equal(result.confirmationAnchors?.length, count);
          if (count) assert.equal(result.confirmationAnchors?.[0]?.confirmedT, rows[28]!.time * 1000);
        }
      }
    });
  }
  it("stricter control rejects a 57% reversal even when the former filter accepted it", () => {
    const reaction = b(27, 100, 103, 90, 97);
    for (const seq of [[...base, swing, reaction], mirror([...base, swing, reaction])]) {
      const high = seq[26]!.h === swing.h;
      const ordinary = evaluateEaReaction(seq, 26, high ? "high" : "low");
      const share = high ? 100 - ordinary.buyers : ordinary.buyers;
      assert.ok(share >= 55 && share < 60);
      assert.notEqual(ordinary.pa, "none");
      const strict = evaluateEaReaction(seq, 26, high ? "high" : "low", true);
      assert.equal(strict.pa, "none");
      assert.equal(strict.sweep, 0);
    }
  });
  for (const [name, reaction] of [
    ["small body", b(27, 99.9, 100, 97, 99.2)],
    ["small displacement", b(27, 101, 101.5, 97, 99.3)],
  ] as const) {
    it(`stricter 0.35 ATR rejects ${name} accepted at 0.3 ATR`, () => {
      for (const seq of [[...base, swing, reaction], mirror([...base, swing, reaction])]) {
        const kind = seq[26]!.h === swing.h ? "high" : "low";
        assert.notEqual(evaluateEaReaction(seq, 26, kind).pa, "none");
        const strict = evaluateEaReaction(seq, 26, kind, true);
        assert.equal(strict.pa, "none");
        assert.equal(strict.sweep, 0);
      }
    });
  }
});
