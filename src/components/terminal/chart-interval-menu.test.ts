import assert from "node:assert/strict";
import { it } from "node:test";
import { matchesInterval } from "./ChartIntervalMenu";

it("searches working interval keys and labels without changing the interval", () => {
  assert.equal(matchesInterval({ key: "5m", label: "5 minutes" }, "5m"), true);
  assert.equal(matchesInterval({ key: "1d", label: "1D" }, " 1D "), true);
  assert.equal(matchesInterval({ key: "2h", label: "2H" }, "2 h"), true);
  assert.equal(matchesInterval({ key: "30m", label: "30 minutes" }, "minutes"), true);
  assert.equal(matchesInterval({ key: "30m", label: "30 minutes" }, "1s"), false);
  assert.equal(matchesInterval({ key: "30m", label: "30 minutes" }, ""), true);
});