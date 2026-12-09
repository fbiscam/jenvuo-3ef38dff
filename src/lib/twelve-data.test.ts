import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { parseTwelveDataBars } from "./twelve-data";

describe("Twelve Data Gold candles", () => {
  it("keeps exact provider wicks and UTC times in ascending order without invented gap bars", () => {
    const bars = parseTwelveDataBars({ status: "ok", values: [
      { datetime: "2026-12-09 04:30:00", open: "4200.10", high: "4209.92", low: "4198.34", close: "4208.70" },
      { datetime: "2026-12-09 04:00:00", open: "4200", high: "4205", low: "4199", close: "4201" },
    ] });
    expect(bars).toHaveLength(2);
    expect(bars[1]).toEqual({ time: Date.parse("2026-12-09T04:30:00Z") / 1000, open: 4200.10, high: 4209.92, low: 4198.34, close: 4208.70, volume: 0 });
  });
  it("rejects provider failures instead of creating substitute candles", () => {
    expect(() => parseTwelveDataBars({ status: "error", code: 429 })).toThrow(/Twelve Data Gold feed unavailable/);
  });
});