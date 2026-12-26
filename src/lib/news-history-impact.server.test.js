import { it, mock } from "bun:test";
import assert from "node:assert/strict";
import { MOVEMENT_FILTER } from "./news-history-impact";
let pages = [], failure = false, ranges = [], filters = [];
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from(table) {
  assert.equal(table, "news_releases");
  const q = { select(value) { assert.equal(value, "id,title,released_at"); return q; }, in() { return q; }, lt() { return q; },
    or(value) { filters.push(value); return q; }, order() { return q; }, async range(start, end) { ranges.push([start, end]); return { data: pages.shift() ?? [], error: failure ? new Error("failed") : null }; } };
  return q;
} } }));
mock.module("./news-calendar.server", () => ({ loadCalendar: async () => [
  { title: "Core CPI m/m", country: "USD", date: new Date(Date.now() + 3600000).toISOString(), impact: "Low" },
  { title: "Untracked release", country: "USD", date: new Date(Date.now() + 3600000).toISOString(), impact: "High" },
  { title: "Holiday", country: "USD", date: new Date().toISOString(), impact: "Holiday" },
] }));
const { loadImpactCalendar } = await import("./news-history-impact.server");
it("corrects before filtering; excludes holidays and never trusts raw High", async () => {
  pages = [[{ id: "a", title: "Core Inflation Rate MoM", released_at: new Date(Date.now() - 86400000).toISOString() }], []];
  ranges = []; filters = [];
  const result = await loadImpactCalendar();
  assert.deepEqual(result.map(e => e.impact), ["High", "Low"]);
  assert.deepEqual(ranges, [[0, 199], [1, 200]]);
  assert.equal(filters[0], MOVEMENT_FILTER);
  assert.ok(MOVEMENT_FILTER.includes("reactions->gold->t15.neq.0"));
  assert.ok(!MOVEMENT_FILTER.includes("base"));
  assert.ok(MOVEMENT_FILTER.includes("reactions->gold->>t15.not.is.null"));
});
it("continues after a short database page instead of silently missing older history", async () => {
  pages = [[{ id: "a", title: "Core Inflation Rate MoM", released_at: new Date(Date.now() - 86400000).toISOString() }],
    [{ id: "b", title: "Untracked release", released_at: new Date(Date.now() - 3600000).toISOString() }]];
  assert.deepEqual((await loadImpactCalendar()).map(e => e.impact), ["High", "High"]);
});
it("history failures do not mislabel important news Low", async () => {
  failure = true;
  await assert.rejects(loadImpactCalendar, /history unavailable/);
  failure = false;
});