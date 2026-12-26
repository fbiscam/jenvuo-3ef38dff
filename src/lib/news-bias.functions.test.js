import { it, mock } from "bun:test";
import assert from "node:assert/strict";

mock.module("@tanstack/react-start", () => ({ createServerFn: () => ({
  middleware() { return this; }, inputValidator() { return this; }, handler(fn) { return fn; },
}) }));
mock.module("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
let allowed = ["XAUUSD"], cached = null, generationCount = 0, claims = 0, roleFailed = false;
mock.module("./news-access.server", () => ({ readNewsPairs: async () => { if (roleFailed) throw Error("access failed"); return allowed; } }));
const now = Date.now();
const event = { id: "qa", event_key: "nfp", title: "Non Farm Payrolls", released_at: new Date(now + 3600_000).toISOString(), actual: null, forecast: 200, previous: 150 };
const rows = Array.from({ length: 6 }, (_, i) => ({ ...event, id: `qa-${i}`, released_at: new Date(now - (i + 1) * 86400000).toISOString(), actual: 200, forecast: 150, reactions: { gold: { base: 2000, t5: -2, t15: -3, t60: -2, hi: 1, lo: -4 } } }));
const db = { from(table) {
  const q = { select() { return q; }, eq() { return q; }, neq() { return q; }, lt() { return q; }, order() { return q; },
    limit: async () => ({ data: rows, error: null }),
    maybeSingle: async () => ({ data: table === "news_releases" ? event : cached, error: null }),
    insert: async () => { claims++; cached = { status: "running", created_at: new Date().toISOString(), result: null }; return { error: null }; },
    update(value) { cached = { ...cached, ...value }; return q; }, then(resolve) { resolve({ error: null }); },
  }; return q;
} };
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
mock.module("./news-bias.server", () => ({ generateNewsBias: async basis => {
  generationCount++; return { status: "ready", stage: basis.stage, at: new Date().toISOString(), pairs: [{ pair: "XAUUSD", direction: "DOWN", reason: "QA measured evidence", samples: 6 }] };
} }));
const { getNewsBias } = await import("./news-bias.functions");
const call = () => getNewsBias({ data: { id: "qa" }, context: {} });
it("denies a no-plan caller before shared data or inference", async () => {
  allowed = []; await assert.rejects(call, /active paid plan/); assert.equal(claims, 0); assert.equal(generationCount, 0); allowed = ["XAUUSD"];
});
it("does not grant access when account validation fails", async () => {
  roleFailed = true; await assert.rejects(call, /access failed/); roleFailed = false; assert.equal(claims, 0);
});
it("stores one analysis and reuses it without a second generation", async () => {
  const first = await call(), second = await call();
  assert.equal(first.pairs[0].direction, "DOWN"); assert.deepEqual(first, second); assert.equal(claims, 1); assert.equal(generationCount, 1);
});
it("does not replay a failed or unknown-billed snapshot", async () => {
  cached = { status: "failed", created_at: new Date().toISOString(), result: null };
  assert.equal((await call()).status, "unavailable"); assert.equal(generationCount, 1);
});
it("shows pending while a shared request is running; old unknown requests stop polling without replay", async () => {
  cached = { status: "running", created_at: new Date().toISOString(), result: null };
  assert.equal((await call()).status, "pending");
  cached.created_at = new Date(now - 11 * 60_000).toISOString();
  assert.equal((await call()).status, "unavailable"); assert.equal(generationCount, 1);
});