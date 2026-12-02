import { describe, it as test } from "node:test";
import assert from "node:assert/strict";
import { BOT_PAIR_REFRESH_MS, isBotPairRunning, mergePairHeartbeats } from "./bot-pair-status";

const now = Date.parse("2026-12-02T06:40:00Z");
const report = (symbol: string, time = now) => ({ mt5_account: "123", symbol, updated_at: new Date(time).toISOString() });

describe("independent bot pair heartbeats", () => {
  test("checks once every minute", () => assert.equal(BOT_PAIR_REFRESH_MS, 60_000));
  test("another pair's report never removes a still-running pair", () => {
    let heartbeats = mergePairHeartbeats({}, [report("EURUSDm")]);
    heartbeats = mergePairHeartbeats(heartbeats, [report("XAUUSDm", now + 1_000), report("BTCUSDm", now + 2_000)]);
    for (const pair of ["EURUSD", "XAUUSD", "BTCUSD"] as const) {
      assert.equal(isBotPairRunning(heartbeats, "123", pair, [], now + 60_000), true);
    }
  });
  test("unreported pairs and other accounts stay inactive", () => {
    const heartbeats = mergePairHeartbeats({}, [report("EURUSD")]);
    assert.equal(isBotPairRunning(heartbeats, "123", "XAUUSD", [], now), false);
    assert.equal(isBotPairRunning(heartbeats, "456", "EURUSD", [], now), false);
  });
  test("each pair expires independently after two minutes without its own report", () => {
    const heartbeats = mergePairHeartbeats({}, [report("EURUSD"), report("XAUUSD", now + 60_000)]);
    assert.equal(isBotPairRunning(heartbeats, "123", "EURUSD", [], now + 119_999), true);
    assert.equal(isBotPairRunning(heartbeats, "123", "EURUSD", [], now + 120_000), false);
    assert.equal(isBotPairRunning(heartbeats, "123", "XAUUSD", [], now + 120_000), true);
  });
  test("stale responses cannot replace a newer heartbeat", () => {
    const heartbeats = mergePairHeartbeats({}, [report("EURUSD")]);
    assert.equal(mergePairHeartbeats(heartbeats, [report("EURUSD", now - 60_000)]), heartbeats);
  });
  test("an ended latest session turns green off", () => {
    const heartbeats = mergePairHeartbeats({}, [report("EURUSD")]);
    assert.equal(isBotPairRunning(heartbeats, "123", "EURUSD", [{ mt5_account: "123", started_at: new Date(now - 60_000).toISOString(), ended_at: new Date(now).toISOString() }], now), false);
  });
});