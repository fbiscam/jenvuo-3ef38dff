import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanSwingObservedIndex, strongSwingKeys, CLEAN_30M_SWING_DEPTH_ATR, is30mSwingHistory } from "./swing-strength";
import { compute30mConfirmations } from "./confirmation-30m";
import { computeSmcOverlay } from "./smc-overlay";
import { visibleLiveSwings } from "./live-swings";

const b = (t: number, o: number, h: number, l: number, c: number) => ({ t: t * 1_800_000, o, h, l, c });
const base = Array.from({ length: 26 }, (_, i) => i === 15 ? b(i, 100, 101, 96, 100)
  : i === 10 ? b(i, 100, 102.5, 99, 100) : b(i, 100, 101, 99, 100));
const swing = b(26, 100.5, 104, 99.5, 100);
const tail = [b(27, 100, 100.5, 99.5, 99.9), b(28, 99.9, 100, 97, 97.5),
  b(29, 98, 99, 97, 98), b(30, 98, 99, 97, 98), b(31, 98, 99, 97, 98)];
const mirror = (bars: typeof base) => bars.map(x => ({ ...x, o: 200-x.o, h: 200-x.l, l: 200-x.h, c: 200-x.c }));
const overlay = (bars: typeof base, forming: typeof swing | null = null) => computeSmcOverlay(
  bars.map(x => ({ time: x.t / 1000, open: x.o, high: x.h, low: x.l, close: x.c, volume: 0 })), bars.at(-1)!.c,
  forming ? { time: forming.t / 1000, open: forming.o, high: forming.h, low: forming.l, close: forming.c, volume: 0 } : null,
  { strict30m: true });

describe("clean 30M High/Low and trades", () => {
  it("keeps the 30M filter active when the first candles have a missing bucket", () => {
    const seq = [...base, swing, ...tail].filter((_, i) => i !== 1);
    assert.equal(is30mSwingHistory(seq), true);
    assert.equal(is30mSwingHistory(seq.map(x => ({ ...x, t: x.t * 2 }))), false);
  });
  it("rejects the short PA/Sweep bypass and forming fifth candle in both directions", () => {
    for (const seq of [[...base, swing, ...tail], mirror([...base, swing, ...tail])]) {
      for (let n = 28; n < seq.length; n++) {
        const result = overlay(seq.slice(0, n), seq[n]!);
        assert.ok(!result.livePivots.some(p => p.t === swing.t));
        assert.ok(!result.confirmationAnchors?.some(p => p.t === swing.t));
        assert.equal(result.swingBreak, null);
      }
    }
  });
  it("keeps a meaningful turn but enters at the fifth closed candle, never backdates", () => {
    for (const seq of [[...base, swing, ...tail], mirror([...base, swing, ...tail])]) {
      const result = overlay(seq);
      const anchor = result.confirmationAnchors?.find(p => p.t === swing.t);
      assert.equal(anchor?.confirmedT, seq[31]!.t);
      assert.ok(result.livePivots.some(p => p.t === swing.t));
      assert.equal(result.swingBreak?.entryT, seq[31]!.t);
      assert.equal(result.swingBreak?.entry, seq[31]!.c);
      assert.equal(result.swingBreak?.sl, anchor?.kind === "high" ? seq[31]!.h : seq[31]!.l);
      assert.deepEqual(overlay(seq).confirmationAnchors, result.confirmationAnchors);
    }
  });
  it("requires the full two-ATR trade leg, mirrored at the boundary", () => {
    const bars = Array.from({ length: 30 }, (_, i) => b(i, 100, 101, 99, 100));
    for (const kind of ["high", "low"] as const) {
      const opposite = { t: bars[10]!.t, price: 100, kind: kind === "high" ? "low" as const : "high" as const };
      const price = kind === "high" ? 104 : 96;
      assert.ok(strongSwingKeys(bars, [opposite, { t: bars[20]!.t, price, kind }], CLEAN_30M_SWING_DEPTH_ATR).has(`${kind}:${bars[20]!.t}`));
      assert.ok(!strongSwingKeys(bars, [opposite, { t: bars[20]!.t, price: price + (kind === "high" ? -0.01 : 0.01), kind }], CLEAN_30M_SWING_DEPTH_ATR).has(`${kind}:${bars[20]!.t}`));
    }
  });
  it("rejects a smaller leg previously accepted by the default confirmation rule", () => {
    const seq = [...base, swing, ...tail];
    const points = [{ t: base[15]!.t, price: 100.5, kind: "low" as const }, { t: swing.t, price: swing.h, kind: "high" as const }];
    assert.ok(compute30mConfirmations(seq, false, points).anchors.some(p => p.t === swing.t));
    assert.ok(!compute30mConfirmations(seq, true, points).anchors.some(p => p.t === swing.t));
  });
  it("rejects a fifth-bar wick retake and a five-left-bar violation", () => {
    const seq = [...base, swing, ...tail];
    const p = { t: swing.t, price: swing.h, kind: "high" as const };
    assert.equal(cleanSwingObservedIndex(seq, p), 31);
    assert.equal(cleanSwingObservedIndex(seq.map(x => x.t === tail[4]!.t ? { ...x, h: 105 } : x), p), null);
    assert.equal(cleanSwingObservedIndex(seq.map(x => x.t === base[22]!.t ? { ...x, h: 105 } : x), p), null);
    assert.equal(cleanSwingObservedIndex(seq.map(x => x.t > swing.t ? { ...x, c: 103.9 } : x), p), null);
  });
  it("does not revive expired reaction evidence at the later noise qualification", () => {
    const seq = [...base, swing, ...tail.map((x, i) => i < 2 ? { ...tail[0]!, t: x.t } : x)];
    assert.ok(!compute30mConfirmations(seq).anchors.some(p => p.t === swing.t));
  });
  it("preserves real ten-fractal history and freezes SL after entry", () => {
    const seq = [...base, swing, ...tail];
    const history = [{ t: base[15]!.t, price: 96, kind: "low" as const, label: "LL" as const, index: 15, confirmedIndex: 25 }];
    assert.deepEqual(visibleLiveSwings(seq, null, 10, history, true, true).confirmed, history);
    const stopped = overlay([...seq, b(32, 98, 100, 97, 99.5)]);
    assert.equal(stopped.swingBreak?.exitReason, "SL");
    assert.equal(stopped.swingBreak?.exit, 99);
  });
  it("leaves hourly next-reaction confirmation unchanged", () => {
    const seq = [...base, swing, ...tail.slice(0, 2)].map(x => ({ ...x, t: x.t * 2 }));
    assert.equal(compute30mConfirmations(seq).anchors.find(p => p.t === swing.t * 2)?.confirmedT, tail[1]!.t * 2);
  });
});