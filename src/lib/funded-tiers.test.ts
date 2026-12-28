import { evaluatePlanAccess } from "./terminal-access.server";
import { it } from "node:test";
import assert from "node:assert/strict";
import { FUNDED_TIERS, TERMINAL_PLANS, fundedTierForBalance, fundedBalanceBlock, botWirePlan } from "./funded-tiers";
import { licenseLimit, isPaidBotSub } from "./mt5-licenses";
import { strategyTier, dailyLimitSeconds } from "./free-plan";
import { getPlanCapabilities } from "./plan-entitlements";
const expected = [
  ["pro", 10000, 29, 10, 1], ["elite", 25000, 49, 20, 1.5],
  ["ultra", 50000, 199, 47, 2], ["premium", 100000, 1299, 324.75, 2], ["vip", 400000, 2499, 624.75, 2],
] as const;
for (const [id, capacity, price, credit, targetPct] of expected) {
  it(`${id} has the owner's price, credit, capacity and daily cap`, () => {
    const t = FUNDED_TIERS.find(t => t.id === id);
    assert.deepEqual(t && [t.id,t.maxBalance,t.price,t.credit,t.targetPct], [id,capacity,price,credit,targetPct]);
    assert.equal(fundedBalanceBlock(id, capacity), null);
    assert.equal(fundedBalanceBlock(id, capacity + 1), "account_capacity");
    assert.equal(fundedBalanceBlock(id, NaN), "balance_unavailable");
  });
}
it("new paid tiers preserve Ultra entitlements and existing binary wire names", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  const expiry = new Date(now + 30 * 86_400_000).toISOString();
  for (const id of ["premium","vip"]) {
    assert.equal(botWirePlan(id), "ultra");
    assert.equal(licenseLimit(id), id === "premium" ? 5 : 6);
    assert.equal(isPaidBotSub({ plan_id:id,status:"active",is_trial:false,current_period_end:null }), true);
    assert.equal(dailyLimitSeconds(strategyTier("paid",id)), null);
    assert.equal(getPlanCapabilities(id).primaryAnalysis,true);
    assert.equal(evaluatePlanAccess({ plan_id:id,status:"active",is_trial:false,current_period_end:expiry,trial_ends_at:null }, now).allowed,true);
  }
  assert.equal(botWirePlan("pro"),"pro");
});

it("paid tiers without a future expiry never grant Terminal access", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  for (const id of ["premium", "vip"]) {
    for (const expiry of [null, new Date(now).toISOString(), new Date(now - 1).toISOString()]) {
      assert.equal(evaluatePlanAccess({ plan_id: id, status: "active", is_trial: false, current_period_end: expiry, trial_ends_at: null }, now).allowed, false);
    }
  }
});

it("inclusive bracket boundaries select the correct fixed monthly tier", () => {
  for (const [balance, id] of [[2500,"pro"],[5000,"pro"],[10000,"pro"],[10000.01,"elite"],[25000,"elite"],[25000.01,"ultra"],[50000,"ultra"],[50000.01,"premium"],[100000,"premium"],[100000.01,"vip"],[200000,"vip"],[400000,"vip"]] as const) {
    assert.equal(fundedTierForBalance(balance)?.id, id);
  }
  for (const balance of [NaN,0,2499,400001]) assert.equal(fundedTierForBalance(balance), undefined);
});
it("Terminal tiers have fixed owner-selected API allocations", () => {
  assert.deepEqual(TERMINAL_PLANS.map(t => [t.id, t.credit]), [["ultra", 47]]);
});
