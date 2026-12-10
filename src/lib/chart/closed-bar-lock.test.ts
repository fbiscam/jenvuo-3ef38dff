import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { lockClosedBars } from "./closed-bar-lock";
import type { OhlcvBar } from "./indicators";

const step = 900;
const bars: OhlcvBar[] = Array.from({ length: 5 }, (_, i) => ({ time: 1700000000 + i * step, open: 4000, high: 4003, low: 3998, close: 4000.05, volume: 10 }));
const now = (bars[4].time + 10) * 1000;

describe("closed candle lock", () => {
  it("keeps a closed candle's colour when a refresh nudges its close by cents", () => {
    const incoming = bars.map((b, i) => i === 1 ? { ...b, close: 3999.95 } : b);
    const result = lockClosedBars(bars, incoming, step, now);
    assert.equal(result[1]?.close, 4000.05);
  });
  it("accepts a large genuine correction", () => {
    const incoming = bars.map((b, i) => i === 1 ? { ...b, high: 4010, close: 4008 } : b);
    assert.equal(lockClosedBars(bars, incoming, step, now)[1]?.close, 4008);
  });
  it("replaces a placeholder candle and leaves the forming candle live", () => {
    const prev = bars.map((b, i) => i === 2 ? { ...b, volume: 0 } : b);
    const incoming = bars.map((b, i) => i === 2 || i === 4 ? { ...b, close: 3999.95 } : b);
    const result = lockClosedBars(prev, incoming, step, now);
    assert.equal(result[2]?.close, 3999.95);
    assert.equal(result[4]?.close, 3999.95);
  });
});
