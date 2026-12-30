import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { gateGoldRestTick, gateGoldScale, gateGoldTick } from "./gate-live-tick";
import { buildLiveBars } from "./live-candle";

describe("Gate Gold live stream", () => {
  it("reads the latest public Gold execution only", () => {
    assert.equal(gateGoldTick({ channel: "futures.trades", event: "update", result: [
      { contract: "XAU_USDT", price: "3600" }, { contract: "BTC_USDT", price: "90000" },
      { contract: "XAU_USDT", price: "3601" }, { contract: "XAU_USDT", price: "9000", is_internal: true },
    ] }), 3601);
    assert.equal(gateGoldTick({ channel: "futures.trades", event: "subscribe", result: { status: "success" } }), null);
    assert.equal(gateGoldTick({ channel: "futures.trades", event: "update", result: [{ contract: "XAU_USDT", price: "NaN" }] }), null);
  });
  it("anchors without a first-tick jump and follows real moves without altering closed candles", () => {
    const scale = gateGoldScale(3600, 3602)!;
    assert.equal(3602 * scale, 3600);
    const bar = { time: 1800, open: 3600, high: 3601, low: 3599, close: 3600, volume: 10 };
    const closed = { ...bar, time: 0 + 1 };
    const next = buildLiveBars([closed, bar], 3598 * scale, 1800);
    assert.deepEqual(next[0], closed);
    assert.equal(next.at(-1)?.open, 3600);
    assert.equal(next.at(-1)?.low, 3598 * scale);
  });
  it("rejects missing seeds and incompatible price scales", () => {
    assert.equal(gateGoldScale(null, 3600), null);
    assert.equal(gateGoldScale(3600, 90000), null);
    assert.equal(gateGoldScale(3600, 0), null);
  });
  it("reads the backup quote for the Gold contract only", () => {
    assert.equal(gateGoldRestTick([{ contract: "BTC_USDT", last: "90000" }, { contract: "XAU_USDT", last: "3542.17" }]), 3542.17);
    assert.equal(gateGoldRestTick([{ contract: "BTC_USDT", last: "90000" }]), null);
    assert.equal(gateGoldRestTick([{ contract: "XAU_USDT", last: "0" }]), null);
    assert.equal(gateGoldRestTick({ label: "TOO_MANY_REQUESTS" }), null);
  });
});
