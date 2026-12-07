import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { stabilizeGoldBars } from "./stable-gold-bars";
import type { OhlcvBar } from "./indicators";

const step = 3600;
const bars: OhlcvBar[] = Array.from({ length: 6 }, (_, i) => ({ time: 1700000000 + i * step, open: 4000 + i, high: 4004 + i, low: 3996 + i, close: 4001 + i, volume: 100 }));
const now = (bars[5].time + 10) * 1000;

describe("stable Gold chart", () => {
  it("keeps closed OHLC and wick levels fixed across a uniform scale refresh", () => {
    const incoming = bars.map((b) => ({ ...b, open: b.open * 1.001, high: b.high * 1.001, low: b.low * 1.001, close: b.close * 1.001 }));
    const result = stabilizeGoldBars(bars, incoming, step, now);
    assert.deepEqual(result.slice(0, -1), bars.slice(0, -1));
    assert.equal(result[5].open, bars[5].open);
    assert.equal(result[5].close, incoming[5].close);
  });
  it("retains observed forming extrema when price retraces or a poll arrives", () => {
    const observed = bars.map((b, i) => i === 5 ? { ...b, high: 4020, low: 3980 } : b);
    const result = stabilizeGoldBars(observed, bars, step, now);
    assert.equal(result[5].high, 4020);
    assert.equal(result[5].low, 3980);
    assert.equal(result[5].close, bars[5].close);
  });
  it("finalizes the old forming bar once on rollover then freezes it", () => {
    const final = bars.map((b, i) => i === 5 ? { ...b, high: 4025, close: 4020 } : b);
    const next = { ...bars[5], time: bars[5].time + step, open: 4020, high: 4022, low: 4018, close: 4021 };
    const time = (next.time + 10) * 1000;
    const result = stabilizeGoldBars(bars, [...final, next], step, time);
    assert.equal(result[5].high, 4025);
    const repoll = stabilizeGoldBars(result, [...bars, next], step, time);
    assert.deepEqual(repoll[5], result[5]);
  });
  it("keeps the last history on an empty poll", () => {
    assert.deepEqual(stabilizeGoldBars(bars, [], step, now), bars);
  });
});