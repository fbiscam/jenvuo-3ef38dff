import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { KILLZONE_MARKETS, activityState, clockParts, marketOpen, windowInstant } from "./killzones";
const market = (key: string) => KILLZONE_MARKETS.find(m => m.key === key)!;
describe("six-market activity desk", () => {
  it("lists exactly the six requested markets", () => assert.deepEqual(KILLZONE_MARKETS.map(m => m.key), ["XAUUSD", "EURUSD", "BTCUSD", "NIFTY", "GBPUSD", "NASDAQ"]));
  it("keeps Bitcoin open on weekends", () => assert.equal(marketOpen(market("BTCUSD"), new Date("2026-12-19T14:00:00Z")), true));
  it("does not show an active Gold killzone while weekend closed", () => assert.equal(activityState(market("XAUUSD"), new Date("2026-12-19T08:00:00Z")).active, undefined));
  it("opens Nifty at 09:15 IST and closes at 15:30 IST", () => {
    assert.equal(marketOpen(market("NIFTY"), new Date("2026-12-15T03:44:00Z")), false);
    assert.equal(marketOpen(market("NIFTY"), new Date("2026-12-15T03:45:00Z")), true);
    assert.equal(marketOpen(market("NIFTY"), new Date("2026-12-15T10:00:00Z")), false);
  });
  it("uses Nasdaq's venue clock through US daylight saving", () => {
    assert.equal(marketOpen(market("NASDAQ"), new Date("2026-07-06T13:30:00Z")), true);
    assert.equal(marketOpen(market("NASDAQ"), new Date("2026-12-15T13:30:00Z")), false);
    assert.equal(marketOpen(market("NASDAQ"), new Date("2026-12-15T14:30:00Z")), true);
  });
  it("converts index activity windows to UTC correctly", () => assert.equal(windowInstant(9.5, market("NASDAQ"), new Date("2026-12-15T16:00:00Z")).toISOString(), "2026-12-15T14:30:00.000Z"));
  it("reads midnight without treating it as hour 24", () => assert.equal(clockParts(new Date("2026-12-15T00:00:00Z"), "UTC").hour, 0));
});
