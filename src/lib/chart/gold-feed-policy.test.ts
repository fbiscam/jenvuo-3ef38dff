import { describe, it } from "node:test";
import { expect } from "./test-expect";
import { goldHistoryEndMs, isTerminalGoldProvider } from "./gold-feed-policy";

describe("terminal gold history providers", () => {
  it("loads Friday trading history on a winter Sunday instead of weekend-only minutes", () => {
    expect(goldHistoryEndMs(Date.parse("2026-12-13T06:35:00Z"))).toBe(Date.parse("2026-12-11T21:59:59.999Z"));
  });
  it("uses the summer close and does not cap an open market", () => {
    expect(goldHistoryEndMs(Date.parse("2026-07-12T06:35:00Z"))).toBe(Date.parse("2026-07-10T20:59:59.999Z"));
    expect(goldHistoryEndMs(Date.parse("2026-12-13T22:00:00Z"))).toBe(undefined);
  });
  it("keeps Gate primary and Binance available as backup", () => {
    expect(isTerminalGoldProvider("Gate")).toBe(true);
    expect(isTerminalGoldProvider("Binance")).toBe(true);
  });

  it("does not re-enable the rejected Twelve Data source", () => {
    expect(isTerminalGoldProvider("Twelve Data")).toBe(false);
  });

  it("rejects the Gemini feed that produced flat bodies and giant wicks", () => {
    expect(isTerminalGoldProvider("Gemini")).toBe(false);
  });

  it("does not replace terminal history with other spot-token books", () => {
    for (const provider of ["KuCoin", "Bitget", "Bybit", "OKX", "Kraken"]) {
      expect(isTerminalGoldProvider(provider)).toBe(false);
    }
  });
});