import { describe, it } from "node:test";
import {
  breakLabelBaseline,
  computeReversalSignal,
  computeLivePivots,
  extendLiveZigzag,
  computeSmcOverlay,
  FRACTAL_RADIUS,
  reversalPressureStrength,
  selectHighConfidencePois,
  structureBadgeTop,
} from "./smc-overlay";
import { expect } from "./test-expect";
import type { OhlcvBar } from "./indicators";

const bar = (i: number, mid: number): OhlcvBar => ({
  time: 1_700_000_000 + i * 1800,
  open: mid,
  high: mid + 1,
  low: mid - 1,
  close: mid,
  volume: 100,
});

describe("smc overlay fractal labels", () => {
  it("keeps stopped Entry/SL until the next confirmed entry replaces the reference", () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ ...bar(i, 100), time: 1_700_000_000 + i * 900 }));
    const add = (open: number, high: number, low: number, close: number) => {
      rows.push({ ...bar(rows.length, close), time: 1_700_000_000 + rows.length * 900, open, high, low, close });
    };
    add(110, 120, 100, 115); // Candle 1 high
    add(110, 115, 105, 112); // Candle 2 lower wick
    add(112, 119.5, 106, 116); // smaller pullback, highest post-pivot wick
    add(107, 119, 98, 104); // larger-range SELL confirmation
    const first = computeSmcOverlay(rows, 104).swingBreak;
    expect(first?.side).toBe("SELL");
    expect(first?.entry).toBe(104);
    add(119, 122, 101, 121); // internal stop, not a new entry
    const stopped = computeSmcOverlay(rows, 121).swingBreak;
    expect(stopped?.entry).toBe(104);
    expect(stopped?.sl).toBe(119.5);
    expect(stopped?.exitReason).toBe("SL");
    add(100, 103, 80, 90); // next low
    add(90, 100, 85, 95); // reference only
    add(95, 100, 82, 90); // intervening pullback wick, still no entry
    expect(computeSmcOverlay(rows, 95).swingBreak?.entry).toBe(104);
    add(99, 110, 85, 103); // larger-range later wick retest, BUY confirms
    const next = computeSmcOverlay(rows, 103).swingBreak;
    expect(next?.side).toBe("BUY");
    expect(next?.entry).toBe(103);
    expect(next?.sl).toBe(82);
  });
  it("the full overlay replaces an open LH endpoint and relabels its next higher wick HH", () => {
    const bars = Array.from({ length: 48 }, (_, i) => bar(i, 100));
    bars[7] = bar(7, 85);
    bars[15] = bar(15, 110);
    bars[28] = bar(28, 90);
    bars[40] = bar(40, 105);
    const first = { ...bar(48, 108), high: 109, low: 107 };
    const before = computeSmcOverlay(bars, first.close, first, { seriesKey: "endpoint-extension-regression" });
    expect(before.livePivots.find(p => p.kind === "high")?.label).toBe("LH");
    expect(before.pivots.some(p => p.t === bars[40]!.time * 1000)).toBe(false);
    const next = { ...bar(49, 111), high: 113, low: 110 };
    const after = computeSmcOverlay([...bars, first], next.close, next, { seriesKey: "endpoint-extension-regression" });
    expect(after.livePivots.find(p => p.kind === "high")?.label).toBe("HH");
    expect(after.livePivots.find(p => p.kind === "high")?.t).toBe(next.time * 1000);
    expect(after.pivots.some(p => p.t === bars[40]!.time * 1000)).toBe(false);
    expect(after.pivots.find(p => p.t === bars[28]!.time * 1000)?.price).toBe(89);
  });
  it("moves a provisional LH to HH on a higher continuing wick without leaving the old endpoint", () => {
    const pivots = [
      { index: 7, confirmedIndex: 14, t: 7, price: 110, kind: "high" as const, label: "H" as const },
      { index: 18, confirmedIndex: 25, t: 18, price: 90, kind: "low" as const, label: "L" as const },
      { index: 29, confirmedIndex: 36, t: 29, price: 105, kind: "high" as const, label: "LH" as const },
    ];
    const tail = { t: 40, price: 108, kind: "high" as const, label: "HH" as const, onFormingCandle: true, barsAfter: 0, confirmIn: 7 };
    const before = extendLiveZigzag(pivots, [tail]);
    expect(before.live[0]?.label).toBe("LH");
    const after = extendLiveZigzag(pivots, [{ ...tail, t: 41, price: 112 }]);
    expect(after.live[0]?.label).toBe("HH");
    expect(after.live[0]?.t).toBe(41);
    expect(after.confirmed.some(p => p.t === 29)).toBe(false);
    expect(pivots[2]?.price).toBe(105);
    expect(after.confirmed[0]?.price).toBe(110);
  });
  it("moves HL to LL on a lower continuing wick, but does not replace history after an opposite confirmed swing", () => {
    const pivots = [
      { index: 7, confirmedIndex: 14, t: 7, price: 90, kind: "low" as const, label: "L" as const },
      { index: 18, confirmedIndex: 25, t: 18, price: 110, kind: "high" as const, label: "H" as const },
      { index: 29, confirmedIndex: 36, t: 29, price: 95, kind: "low" as const, label: "HL" as const },
    ];
    const tail = { t: 40, price: 88, kind: "low" as const, label: "LL" as const, onFormingCandle: true, barsAfter: 0, confirmIn: 7 };
    expect(extendLiveZigzag(pivots, [tail]).live[0]?.label).toBe("LL");
    const confirmed = [...pivots, { ...pivots[1]!, index: 38, confirmedIndex: 45, t: 38 }];
    expect(extendLiveZigzag(confirmed, [tail]).confirmed).toHaveLength(4);
  });
  it("does not lock a live high merely because a provisional opposite wick printed", () => {
    const candles = Array.from({ length: 40 }, (_, t) => ({ t, o: 100, h: 101, l: 99, c: 100 }));
    candles[35] = { t: 35, o: 105, h: 110, l: 104, c: 108 };
    candles[37] = { t: 37, o: 100, h: 101, l: 95, c: 96 };
    const high = computeLivePivots(candles, null, [], FRACTAL_RADIUS, true).find(p => p.kind === "high");
    expect(high?.confirmedByOpposite === true).toBe(false);
    expect((high?.confirmIn ?? 0) > 0).toBe(true);
  });
  it("labels a small turn immediately without waiting for 1 ATR or older candles to roll off", () => {
    // Falling leg: every earlier candle has a higher high than the bounce.
    const candles = Array.from({ length: 30 }, (_, t) => ({ t, o: 200 - t * 2, h: 201 - t * 2, l: 198 - t * 2, c: 199 - t * 2 }));
    candles[29] = { t: 29, o: 142, h: 143, l: 130, c: 131 };
    const small = { t: 30, o: 131, h: 132, l: 130.5, c: 131.5 };
    const flat = computeLivePivots(candles, small, [], FRACTAL_RADIUS, true);
    expect(flat.find(p => p.kind === "low")?.price).toBe(130);
    expect(flat.find(p => p.kind === "high")?.t).toBe(30);
    expect(flat.find(p => p.kind === "high")?.price).toBe(132);
    const bounce = { t: 30, o: 131, h: 136, l: 130.5, c: 135 };
    const live = computeLivePivots(candles, bounce, [], FRACTAL_RADIUS, true);
    const high = live.find(p => p.kind === "high");
    expect(high?.t).toBe(30); expect(high?.price).toBe(136); expect(high?.onFormingCandle).toBe(true);
    // The bot path (not instant) keeps its own confirmation and gets no early label.
    expect(computeLivePivots(candles, bounce, []).find(p => p.kind === "high")).toBe(undefined);
  });
  it("retains exit data after a fresh opposite swing for the notice, not active lines", () => {
    const bars = Array.from({ length: 48 }, (_, i) => ({ ...bar(i, 100), time: 1_700_000_000 + i * 900 }));
    bars[15] = { ...bars[15]!, open: 105, high: 107, low: 104, close: 106 };
    bars[28] = { ...bars[28]!, open: 94, high: 96, low: 89, close: 95 };
    bars[40] = { ...bars[40]!, open: 104, high: 108, low: 102, close: 105 };
    for (let i = 41; i < 48; i++) {
      const step = (i - 41) * 0.5;
      bars[i] = { ...bars[i]!, open: 104 - step, high: 104.5 - step, low: 102.5 - step, close: 103 - step };
    }
    bars[44] = { ...bars[44]!, open: 102.5, high: 107, low: 100, close: 101.5 }; // range 7 > C1 6 and C2 2
    const forming = { ...bar(48, 98), time: 1_700_000_000 + 48 * 900, open: 99, high: 99.5, low: 97 };
    const smc = computeSmcOverlay(bars, 98, forming);
    const low = smc.livePivots?.find((p) => p.kind === "low" && p.onFormingCandle);
    expect(low?.price).toBe(97);
    expect(smc.swingBreak?.entry).toBe(101.5);
    // Bar 46 is the first post-entry low turn; no 1-ATR wait until bar 47.
    expect(smc.swingBreak?.exitT).toBe((1_700_000_000 + 46 * 900) * 1000);
    expect(smc.swingBreak?.exitReason).toBe("Fresh swing");
    const moved = computeSmcOverlay(bars, 97, { ...forming, low: 96, close: 97 });
    expect(moved.livePivots?.find((p) => p.kind === "low" && p.onFormingCandle)?.price).toBe(96);
    expect(moved.swingBreak).toEqual(smc.swingBreak);
  });
  it("confirms a fixed swing after seven closed candles, not six", () => {
    expect(FRACTAL_RADIUS).toBe(7);
    const bars = Array.from({ length: 50 }, (_, i) => bar(i, 100 + i * 0.01));
    bars[15] = bar(15, 110);
    bars[28] = bar(28, 95);
    bars[40] = bar(40, 120);
    const pivotTime = bars[40]?.time;
    if (pivotTime === undefined) throw new Error("Missing test peak");
    const before = computeSmcOverlay(bars.slice(0, 47), 100);
    expect(before.pivots.some((p) => p.t === pivotTime * 1000)).toBe(false);
    const confirmed = computeSmcOverlay(bars.slice(0, 48), 100);
    const peak = confirmed.pivots.find((p) => p.t === pivotTime * 1000);
    expect(peak?.label).toBe("HH");
    expect(peak?.price).toBe(121);
    const later = computeSmcOverlay(bars, 100);
    expect(later.pivots.find((p) => p.t === pivotTime * 1000)?.label).toBe("HH");
    expect(later.pivots.find((p) => p.t === pivotTime * 1000)?.price).toBe(121);
  });

  it("alternates highs and lows like ZigZag: a lower second high is not labelled", () => {
    const bars = Array.from({ length: 70 }, (_, i) => bar(i, 100));
    bars[15] = bar(15, 120);
    bars[30] = bar(30, 112);
    bars[45] = bar(45, 90);
    const smc = computeSmcOverlay(bars, 100);
    expect(smc.pivots.some((p) => p.t === bars[30]!.time * 1000)).toBe(false);
  });

  it("keeps structure and break labels inside the chart at extreme wicks", () => {
    expect(structureBadgeTop(1, true, 300)).toBe(2);
    expect(structureBadgeTop(299, false, 300)).toBe(280);
    expect(breakLabelBaseline(1, true, 300)).toBe(15);
    expect(breakLabelBaseline(299, false, 300)).toBe(297);
  });

  it("labels an equal-low double bottom once after seven candles from the last touch", () => {
    const bars = Array.from({ length: 55 }, (_, i) => bar(i, 100));
    bars[15] = bar(15, 90);
    bars[28] = bar(28, 110);
    bars[40] = bar(40, 95);
    bars[42] = bar(42, 95);
    const lastTouch = bars[42]?.time;
    if (lastTouch === undefined) throw new Error("Missing double-bottom candle");
    const before = computeSmcOverlay(bars.slice(0, 49), 100);
    expect(before.pivots.some((p) => p.t === lastTouch * 1000)).toBe(false);
    const confirmed = computeSmcOverlay(bars.slice(0, 50), 100);
    const lows = confirmed.pivots.filter((p) => p.kind === "low" && p.price === 94);
    expect(lows).toHaveLength(1);
    expect(lows[0]?.t).toBe(lastTouch * 1000);
    expect(lows[0]?.label).toBe("HL");
    expect(computeSmcOverlay(bars, 100).pivots.find((p) => p.t === lastTouch * 1000)?.label).toBe("HL");
  });

  it("only labels swings with seven lower candles on each side", () => {
    // Zig-zag with a 25-bar period: swings every ~12 bars.
    const bars = Array.from({ length: 200 }, (_, i) => bar(i, 100 + 10 * Math.sin((i / 25) * 2 * Math.PI) + i * 0.05));
    const smc = computeSmcOverlay(bars, bars.at(-1)!.close);
    expect(smc.pivots.length > 0).toBe(true);
    for (const p of smc.pivots) {
      const idx = bars.findIndex((b) => b.time * 1000 === p.t);
      const around = bars.slice(idx - FRACTAL_RADIUS, idx + FRACTAL_RADIUS + 1).filter((_, k) => k !== FRACTAL_RADIUS);
      if (p.kind === "high") expect(around.every((b) => b.high < p.price)).toBe(true);
      else expect(around.every((b) => b.low > p.price)).toBe(true);
    }
  });

  it("shows a fresh high instantly, even on the forming candle (ZigZag timing)", () => {
    const base = Array.from({ length: 40 }, (_, i) => ({ t: i, o: 100, h: 101 + (i === 15 ? 5 : 0), l: 99, c: 100 }));
    const confirmed = [{ index: 15, confirmedIndex: 25, t: 15, price: 106, kind: "high" as const, label: "H" as const }];
    const peak = { t: 40, o: 100, h: 110, l: 99.5, c: 108 };
    const live = computeLivePivots(base, peak, confirmed, FRACTAL_RADIUS, true).find((p) => p.kind === "high");
    expect(live?.label).toBe("HH");
    expect(live?.price).toBe(110);
    expect(live?.onFormingCandle).toBe(true);
    // Next candle closes bullish without a new extreme: label stays on the peak.
    const up = { t: 41, o: 108, h: 109, l: 107, c: 108.5 };
    expect(computeLivePivots([...base, peak, up], null, confirmed, FRACTAL_RADIUS, true).find((p) => p.kind === "high")?.price).toBe(110);
  });

  it("derives BOS/CHoCH and liquidity only from confirmed seven-bar pivots", () => {
    const bars = Array.from({ length: 80 }, (_, i): OhlcvBar => ({
      time: 1_700_000_000 + i * 1800,
      open: 100,
      high: i === 20 ? 120 : i === 45 ? 122 : 105 + (i % 3) * 0.1,
      low: i === 60 ? 85 : 95 - (i % 2) * 0.1,
      close: i === 45 ? 121 : 100,
      volume: 100,
    }));
    const smc = computeSmcOverlay(bars, bars.at(-1)?.close ?? null);
    const isTenBarPivot = (price: number, kind: "high" | "low") => {
      const idx = bars.findIndex((b) => (kind === "high" ? b.high : b.low) === price);
      if (idx < FRACTAL_RADIUS || idx >= bars.length - FRACTAL_RADIUS) return false;
      const neighbours = bars
        .slice(idx - FRACTAL_RADIUS, idx + FRACTAL_RADIUS + 1)
        .filter((_, offset) => offset !== FRACTAL_RADIUS);
      return kind === "high"
        ? neighbours.every((b) => b.high < price)
        : neighbours.every((b) => b.low > price);
    };

    expect(smc.breaks.length > 0).toBe(true);
    for (const event of smc.breaks) {
      expect(isTenBarPivot(event.level, event.dir === "bullish" ? "high" : "low")).toBe(true);
    }
    for (const price of smc.buySide) expect(isTenBarPivot(price, "high")).toBe(true);
    for (const price of smc.sellSide) expect(isTenBarPivot(price, "low")).toBe(true);
  });

  it("keeps only the strongest untouched demand, supply and directional FVG", () => {
    const base = { status: "UNMITIGATED" as const, mitigated_t: null };
    const result = selectHighConfidencePois(
      {
        order_blocks: [
          { ...base, type: "DEMAND", index: 10, t: 10, top: 98, bottom: 96, displacement: true, swept_liquidity: true, is_fvg_aligned: true },
          { ...base, type: "DEMAND", index: 20, t: 20, top: 100, bottom: 99, displacement: true, swept_liquidity: true, is_fvg_aligned: true },
          { ...base, type: "SUPPLY", index: 30, t: 30, top: 106, bottom: 105, displacement: true, swept_liquidity: true, is_fvg_aligned: true },
          { ...base, type: "SUPPLY", index: 31, t: 31, top: 104, bottom: 103, displacement: true, swept_liquidity: false, is_fvg_aligned: true },
        ],
        fair_value_gaps: [
          { ...base, type: "BULLISH_FVG", index: 11, t: 11, top: 95, bottom: 94, ce: 94.5, size: 1 },
          { ...base, type: "BULLISH_FVG", index: 21, t: 21, top: 95.5, bottom: 93.5, ce: 94.5, size: 2 },
          { ...base, type: "BEARISH_FVG", index: 31, t: 31, top: 108, bottom: 107, ce: 107.5, size: 2 },
          { ...base, type: "BEARISH_FVG", index: 32, t: 32, top: 106, bottom: 105, ce: 105.5, size: 1 },
        ],
      },
      101,
    );

    expect(result.orderBlocks.filter((zone) => zone.type === "DEMAND")).toHaveLength(1);
    expect(result.orderBlocks.filter((zone) => zone.type === "SUPPLY")).toHaveLength(1);
    expect(result.orderBlocks.some((zone) => zone.index === 31)).toBe(false);
    expect(result.fvgs.filter((gap) => gap.type === "BULLISH_FVG")).toHaveLength(1);
    expect(result.fvgs.filter((gap) => gap.type === "BEARISH_FVG")).toHaveLength(1);
    const allZones = [...result.orderBlocks, ...result.fvgs];
    for (let i = 0; i < allZones.length; i++) {
      for (let j = i + 1; j < allZones.length; j++) {
        expect(allZones[i].bottom >= allZones[j].top || allZones[i].top <= allZones[j].bottom).toBe(true);
      }
    }
  });

  it("keeps isolated reversal clues below strong pressure", () => {
    const strength = reversalPressureStrength({
      directionalAgreement: 0.4,
      displacement: 0.8,
      footprint: 1,
      confirmation: 0.1,
      followThrough: 0.15,
      streak: 0.2,
      evidence: 1,
      directionalBias: 0.45,
      efficiency: 0.2,
      persistence: 0.2,
    });
    expect(strength < 0.25).toBe(true);
  });

  it("never treats one extreme footprint as strong confidence", () => {
    const strength = reversalPressureStrength({
      directionalAgreement: 0.5,
      displacement: 1,
      footprint: 1,
      confirmation: 0,
      followThrough: 0,
      streak: 0,
      evidence: 0,
      directionalBias: 0.5,
      efficiency: 0,
      persistence: 0,
    });
    expect(strength <= 0.2).toBe(true);
  });

  it("reserves high pressure for confirmed, efficient reversals", () => {
    const weak = reversalPressureStrength({
      directionalAgreement: 0.25,
      displacement: 0.45,
      footprint: 0.7,
      confirmation: 0.3,
      followThrough: 0.35,
      streak: 0.35,
      evidence: 1,
      directionalBias: 0.55,
      efficiency: 0.35,
      persistence: 0.4,
    });
    const strong = reversalPressureStrength({
      directionalAgreement: 0.45,
      displacement: 1,
      footprint: 1,
      confirmation: 1,
      followThrough: 0.95,
      streak: 1,
      evidence: 1,
      directionalBias: 0.95,
      efficiency: 0.9,
      persistence: 0.9,
    });
    expect(strong > weak).toBe(true);
    expect(strong >= 0.4).toBe(true);
  });

  it("penalizes contradictory directional flow", () => {
    const shared = {
      directionalAgreement: 0.32,
      displacement: 0.7,
      footprint: 0.8,
      confirmation: 0.8,
      followThrough: 0.7,
      streak: 0.7,
      evidence: 1,
      efficiency: 0.7,
      persistence: 0.7,
    };
    const aligned = reversalPressureStrength({ ...shared, directionalBias: 0.85 });
    const opposed = reversalPressureStrength({ ...shared, directionalBias: 0.2 });
    expect(aligned > opposed).toBe(true);
  });

  it("keeps a confirmed swing pressure fixed when later volatility changes", () => {
    const base = Array.from({ length: 70 }, (_, i): OhlcvBar => ({
      time: 1_700_000_000 + i * 3600,
      open: 100,
      high: i === 12 ? 110 : i === 35 ? 120 : 103 + (i % 3) * 0.1,
      low: i === 24 ? 90 : i === 52 ? 80 : 97 - (i % 2) * 0.1,
      close: i > 35 && i <= 45 ? 98 : i > 52 ? 102 : 100,
      volume: 100,
    }));
    const initial = computeSmcOverlay(base, base.at(-1)?.close ?? null);
    const high = initial.pivots.find((pivot) => pivot.kind === "high" && pivot.price === 120);
    expect(high != null).toBe(true);
    const initialPressure = high ? initial.pressure?.[high.t] : undefined;

    const later = Array.from({ length: 20 }, (_, offset): OhlcvBar => ({
      time: 1_700_000_000 + (70 + offset) * 3600,
      open: 100,
      high: 115,
      low: 85,
      close: 100,
      volume: 100,
    }));
    const extended = computeSmcOverlay([...base, ...later], 100);
    expect(high ? extended.pressure?.[high.t] : undefined).toBe(initialPressure);
  });

  it("does not count a wick-only reaction as body displacement", () => {
    const bars = Array.from({ length: 60 }, (_, i): OhlcvBar => ({
      time: 1_700_000_000 + i * 3600,
      open: 100,
      high: i === 12 ? 110 : i === 35 ? 120 : i > 35 && i <= 45 ? 105 + (i % 3) * 0.1 : 103 + (i % 3) * 0.1,
      low: i === 24 ? 90 : i > 35 && i <= 45 ? 70 - (i % 2) * 0.1 : 97 - (i % 2) * 0.1,
      close: 100,
      volume: 100,
    }));
    const smc = computeSmcOverlay(bars, 100);
    const high = smc.pivots.find((pivot) => pivot.kind === "high" && pivot.price === 120);
    const buy = high ? smc.pressure?.[high.t] : undefined;
    expect(buy != null).toBe(true);
    expect((buy ?? 0) >= 25).toBe(true);
  });

  it("always provides TP1 and TP2 after confirmation when liquidity is absent", () => {
    const candles = [
      { t: 1, o: 100, h: 101, l: 99, c: 100 },
      { t: 2, o: 100, h: 110, l: 99, c: 108 },
      { t: 3, o: 107, h: 108, l: 98, c: 99 },
      { t: 4, o: 99.5, h: 100.1, l: 97, c: 98 },
    ];
    const signal = computeReversalSignal(
      candles,
      null,
      [{ t: 2, price: 110, kind: "high", label: "HH" }],
      { 2: 15 },
      2,
      [],
      [],
    );
    expect(signal?.stage).toBe("confirmed");
    expect(signal?.entry).toBe(98);
    expect(signal?.score).toBe(85);
    expect(signal?.tp1).toBeCloseTo(79.7);
    expect(signal?.tp2).toBeCloseTo(61.4);
  });

  it("uses opposing liquidity for TP1 only when it sits between 1R and TP2", () => {
    const candles = [
      { t: 1, o: 100, h: 101, l: 99, c: 100 },
      { t: 2, o: 100, h: 110, l: 99, c: 108 },
      { t: 3, o: 107, h: 108, l: 98, c: 99 },
      { t: 4, o: 99.5, h: 100.1, l: 97, c: 98 },
    ];
    const signal = computeReversalSignal(
      candles,
      null,
      [{ t: 2, price: 110, kind: "high", label: "HH" }],
      { 2: 15 },
      2,
      [],
      [85],
    );
    expect(signal?.tp1).toBe(85);
    expect((signal?.tp1 ?? 0) > (signal?.tp2 ?? 0)).toBe(true);
  });

  it("does not confirm a reversal from a wick-only break", () => {
    const signal = computeReversalSignal(
      [
        { t: 1, o: 100, h: 101, l: 99, c: 100 },
        { t: 2, o: 100, h: 110, l: 99, c: 108 },
        { t: 3, o: 102, h: 103, l: 98, c: 101 },
        { t: 4, o: 101, h: 102, l: 99, c: 100.5 },
      ],
      null,
      [{ t: 2, price: 110, kind: "high", label: "HH" }],
      { 2: 15 },
      2,
      [],
      [],
    );
    expect(signal?.stage).toBe("alert");
    expect(signal?.entry).toBe(null);
  });

  it("waits for the second candle to retest and hold the body-break level", () => {
    const signal = computeReversalSignal(
      [
        { t: 1, o: 100, h: 101, l: 99, c: 100 },
        { t: 2, o: 100, h: 110, l: 99, c: 108 },
        { t: 3, o: 107, h: 108, l: 98, c: 99 },
        { t: 4, o: 98.5, h: 98.8, l: 96, c: 97 },
      ],
      null,
      [{ t: 2, price: 110, kind: "high", label: "HH" }],
      { 2: 15 },
      2,
      [],
      [],
    );
    expect(signal?.stage).toBe("alert");
    expect(signal?.entry).toBe(null);
  });

  it("rejects a two-candle reversal when pressure is not directionally aligned", () => {
    const signal = computeReversalSignal(
      [
        { t: 1, o: 100, h: 101, l: 99, c: 100 },
        { t: 2, o: 100, h: 110, l: 99, c: 108 },
        { t: 3, o: 107, h: 108, l: 98, c: 99 },
        { t: 4, o: 99.5, h: 100.1, l: 97, c: 98 },
      ],
      null,
      [{ t: 2, price: 110, kind: "high", label: "HH" }],
      { 2: 50 },
      2,
      [],
      [],
    );
    expect(signal?.stage).toBe("alert");
    expect(signal?.entry).toBe(null);
  });
});
