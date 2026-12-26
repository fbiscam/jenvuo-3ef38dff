import { it } from "node:test";
import assert from "node:assert/strict";
import { isUpcomingHighImpact, isVisibleNewsEvent } from "./upcoming-news";

const now = Date.parse("2026-11-26T12:22:00Z");
it("shows only High impact, never Medium or Low", () => {
  const date = "2026-11-26T13:00:00Z";
  assert.equal(isUpcomingHighImpact({ date, impact: "High" }, now), true);
  assert.equal(isUpcomingHighImpact({ date, impact: "Medium" }, now), false);
  assert.equal(isUpcomingHighImpact({ date, impact: "Low" }, now), false);
});
it("hides released events, including at the exact release time", () => {
  assert.equal(isUpcomingHighImpact({ date: "2026-11-26T12:21:00Z", impact: "High" }, now), false);
  assert.equal(isUpcomingHighImpact({ date: "2026-11-26T12:22:00Z", impact: "High" }, now), false);
  assert.equal(isUpcomingHighImpact({ date: "2026-11-26T13:00:00Z", impact: "High", actual: 0 }, now), false);
  assert.equal(isUpcomingHighImpact({ date: "invalid", impact: "High" }, now), false);
});
it("keeps a released event for two hours to show its actual-data analysis", () => {
  assert.equal(isVisibleNewsEvent({ date: new Date(now - 3600_000).toISOString(), impact: "High" }, now), true);
  assert.equal(isVisibleNewsEvent({ date: new Date(now - 2 * 3600_000 - 1).toISOString(), impact: "High" }, now), false);
  assert.equal(isVisibleNewsEvent({ date: new Date(now).toISOString(), impact: "Medium" }, now), false);
});