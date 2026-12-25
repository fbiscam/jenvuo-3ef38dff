import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readDailyTokenUsage, readExtensionEntitlement, startOfUtcDay } from "./extension-billing.server";

type LedgerRow = { user_id: string; reason: string; created_at: string; prompt_tokens: number; completion_tokens: number; metadata: { api_key_id: string } };
function clientFor(planId: string, rows: LedgerRow[], fail = false, subscription: Record<string, unknown> = {}) {
  return { from(table: string) {
    const filters: Array<(row: LedgerRow) => boolean> = [];
    let head = false;
    let range: [number, number] | null = null;
    const query = {
      select(_fields: string, options?: { head?: boolean }) { head = !!options?.head; return query; },
      eq(field: string, value: string) { filters.push(row => (row as unknown as Record<string, unknown>)[field] === value); return query; },
      gte(_field: string, value: string) { filters.push(row => row.created_at >= value); return query; },
      order() { return query; },
      range(from: number, to: number) { range = [from, to]; return query; },
      maybeSingle() {
        return Promise.resolve({ data: table === "user_subscriptions" ? { plan_id: planId, status: "active", current_period_end:new Date(Date.now()+86400000).toISOString(), ...subscription }
          : table === "credit_balances" ? { balance: 100 }
          : { wallet_usd: 35, extension_key_limit: 3 } });
      },
      then(resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) {
        const filtered = rows.filter(row => filters.every(filter => filter(row)));
        return Promise.resolve({ data: fail ? null : head ? null : range ? filtered.slice(range[0], range[1] + 1) : filtered,
          count: filtered.length, error: fail ? { message: "read failed" } : null }).then(resolve, reject);
      },
    };
    return query;
  } };
}
const row = (key: string, tokens: number, createdAt = new Date().toISOString()): LedgerRow => ({
  user_id: "account", reason: "extension_api", created_at: createdAt,
  prompt_tokens: tokens, completion_tokens: 0, metadata: { api_key_id: key },
});

describe("shared API quota enforcement", () => {
  for (const [plan, tokens, rpm] of [["pro", 1_000_000, 10], ["elite", 2_000_000, 15], ["ultra", 2_000_000, 25]] as const) {
    it(`${plan} rejects daily exhaustion shared across two keys with the requested message`, async () => {
      const result = await readExtensionEntitlement(clientFor(plan, [row("one", tokens / 2), row("two", tokens / 2)]), "account");
      assert.equal(result.allowed, false);
      assert.equal(result.status, 429);
      assert.equal(result.tokensRemainingToday, 0);
      assert.match(result.error!, /Daily token limit reached/);
    });
    it(`${plan} allows the last RPM slot and blocks the next across keys`, async () => {
      const rows = Array.from({ length: rpm - 1 }, (_, i) => row(i % 2 ? "one" : "two", 1));
      assert.equal((await readExtensionEntitlement(clientFor(plan, rows), "account")).allowed, true);
      const result = await readExtensionEntitlement(clientFor(plan, [...rows, row("two", 1)]), "account");
      assert.equal(result.status, 429);
      assert.equal(result.rateLimited, true);
      assert.match(result.error!, new RegExp(`${rpm} requests per minute`));
    });
  }
  it("counts usage beyond 2,000 requests and groups keys without losing rows", async () => {
    const rows = Array.from({ length: 2101 }, (_, i) => row(i % 2 ? "one" : "two", 1000));
    const usage = await readDailyTokenUsage(clientFor("ultra", rows), "account");
    assert.equal(usage.total, 2_101_000);
    assert.equal(usage.byKey.get("one")?.tokens, 1_050_000);
    assert.equal(usage.byKey.get("two")?.tokens, 1_051_000);
    assert.equal((await readExtensionEntitlement(clientFor("ultra", rows), "account")).status, 429);
  });
  it("resets daily usage at 00:00 UTC and ignores other accounts", async () => {
    const yesterday = new Date(new Date(startOfUtcDay()).getTime() - 1).toISOString();
    const usage = await readDailyTokenUsage(clientFor("pro", [row("one", 1_000_000, yesterday),
      { ...row("two", 1_000_000), user_id: "other-account" }, row("one", 100)]), "account");
    assert.equal(usage.total, 100);
  });
  it("never treats a failed usage read as zero usage", async () => {
    await assert.rejects(readExtensionEntitlement(clientFor("pro", [], true), "account"), /usage could not be checked/);
  });
});
 describe("expired subscription API guard", () => {
  it("refuses expired paid plans even with API credit left", async () => {
    const result = await readExtensionEntitlement(clientFor("ultra", [], false, { current_period_end: new Date(Date.now() - 1000).toISOString() }), "account");
    assert.equal(result.allowed, false); assert.equal(result.status, 403); assert.equal(result.balance, 100); assert.match(result.error!, /Your plan has ended/);
  });
  it("refuses a lapsed plan already changed to Free", async () => {
    const result = await readExtensionEntitlement(clientFor("free", [], false, { lapsed_plan_id: "ultra", lapsed_at: new Date().toISOString() }), "account");
    assert.equal(result.allowed, false); assert.equal(result.status, 403);
  });
  it("approved renewal restores API use without changing credit", async () => {
    const result = await readExtensionEntitlement(clientFor("ultra", [], false, { current_period_end: new Date(Date.now() + 60000).toISOString(), lapsed_plan_id: "ultra", lapsed_at: new Date().toISOString() }), "account");
    assert.equal(result.allowed, true); assert.equal(result.balance, 100);
  });
 });

it("Free credit cannot unlock Chat or API without an active plan",async()=>{const r=await readExtensionEntitlement(clientFor("free",[]),"account");assert.equal(r.allowed,false);assert.equal(r.status,403);assert.match(r.error!,/active Terminal plan/);});
it("a paid row with no deadline cannot unlock API use",async()=>{const r=await readExtensionEntitlement(clientFor("ultra",[],false,{current_period_end:null}),"account");assert.equal(r.allowed,false);assert.equal(r.status,403);});
it("an authorized active trial can use the API until its deadline",async()=>{const r=await readExtensionEntitlement(clientFor("ultra",[],false,{is_trial:true,trial_ends_at:new Date(Date.now()+86400000).toISOString()}),"account");assert.equal(r.allowed,true);});
