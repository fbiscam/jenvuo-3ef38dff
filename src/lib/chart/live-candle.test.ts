import { describe, it } from "node:test";
import { expect } from "./test-expect";
import { buildLiveBars, liveStreamMatchesHistory } from "./live-candle";
import type { OhlcvBar } from "./indicators";

const bars: OhlcvBar[] = Array.from({ length: 24 }, (_, index) => ({
  time: 1_700_000_000 + index * 1800,
  open: 4260 + index * 0.1,
  high: 4262 + index * 0.1,
  low: 4258 + index * 0.1,
  close: 4261 + index * 0.1,
  volume: 100,
}));

describe("live candle normalization", () => {
  it("does not mix the EURUSDT stream into Yahoo forex history", () => {
    expect(liveStreamMatchesHistory("EURUSD", "Yahoo Finance")).toBe(false);
    expect(liveStreamMatchesHistory("EURUSD", undefined)).toBe(false);
    expect(liveStreamMatchesHistory("EURUSD", "Binance")).toBe(true);
    expect(liveStreamMatchesHistory("BTCUSD", "Binance")).toBe(true);
  });
  it("updates a valid active candle without changing its open", () => {
    const result = buildLiveBars(bars, 4265, bars.at(-1)?.time ?? 0);
    expect(result.at(-1)?.open).toBe(bars.at(-1)?.open);
    expect(result.at(-1)?.close).toBe(4265);
    expect(result.at(-1)?.high).toBe(4265);
  });

  it("rejects a mismatched quote that would create a full-height candle", () => {
    const result = buildLiveBars(bars, 2600, bars.at(-1)?.time ?? 0);
    expect(result.at(-1)?.close).toBe(bars.at(-1)?.close);
    expect(result.at(-1)?.low).toBe(bars.at(-1)?.low);
  });

  it("drops malformed OHLC rows before rendering", () => {
    const malformed = { ...bars[5], high: bars[5].low - 10 };
    const result = buildLiveBars([...bars, malformed], null, bars.at(-1)?.time ?? 0);
    expect(result.some((bar) => bar.high < bar.low)).toBe(false);
  });
});
 it("starts a new forming candle at the time boundary even with an unchanged price", () => {
    const last = bars.at(-1)!;
    const result = buildLiveBars(bars, last.close, last.time + 1800);
    expect(result.length).toBe(bars.length + 1);
    expect(result.at(-1)?.time).toBe(last.time + 1800);
    expect(result.at(-1)?.close).toBe(last.close);
    expect(result[result.length - 2]?.low).toBe(last.low);
 });
 it("shows a fresh live low immediately without moving earlier candles", () => {
    const last = bars.at(-1)!;
    const result = buildLiveBars(bars, last.low - 1, last.time);
    expect(result.at(-1)?.low).toBe(last.low - 1);
    expect(result[0]?.low).toBe(bars[0]?.low);
 });
