import { it as test } from "node:test";
import assert from "node:assert/strict";
import { isMarketClosed } from "../signals/qualification";
import { isFxWeekend } from "./swing-bot";

test("winter Friday retains all four final 15M bars until 22:00 UTC", () => {
  for (const minute of [0, 15, 30, 45]) {
    const d = new Date(Date.UTC(2026, 11, 11, 21, minute));
    assert.equal(isMarketClosed(d), false);
    assert.equal(isFxWeekend(d.getTime() / 1000), false);
  }
  assert.equal(isMarketClosed(new Date("2026-12-11T22:00:00Z")), true);
});
test("winter weekend reopens Sunday at 22:00 UTC", () => {
  assert.equal(isMarketClosed(new Date("2026-12-13T21:59:00Z")), true);
  assert.equal(isMarketClosed(new Date("2026-12-13T22:00:00Z")), false);
});
test("summer weekend follows New York daylight saving", () => {
  assert.equal(isMarketClosed(new Date("2026-07-10T20:59:00Z")), false);
  assert.equal(isMarketClosed(new Date("2026-07-10T21:00:00Z")), true);
  assert.equal(isMarketClosed(new Date("2026-07-12T20:59:00Z")), true);
  assert.equal(isMarketClosed(new Date("2026-07-12T21:00:00Z")), false);
});
