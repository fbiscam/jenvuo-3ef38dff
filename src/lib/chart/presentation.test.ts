import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { candleChange, futureChartTimes } from "./presentation";

describe("chart presentation maths", () => {
  it("extends 15-minute time points two days beyond the last real candle without prices", () => {
    const times = futureChartTimes(1800000000, 900);
    assert.equal(times[0], 1800000900);
    assert.equal(times.at(-1), 1800172800);
    assert.equal(times.length, 192);
  });
  it("rejects invalid time steps", () => {
    assert.deepEqual(futureChartTimes(1800000000, 0), []);
  });
  it("computes the requested OHLC change from candle open, not previous close", () => {
    const change = candleChange(3782.670, 3782.220);
    assert.equal(change.amount.toFixed(3), "-0.450");
    assert.equal(change.percent.toFixed(2), "-0.01");
  });
});