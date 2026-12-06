import { evaluatePlanAccess } from "./terminal-access.server";
import { it } from "node:test";
import assert from "node:assert/strict";
import { FUNDED_TIERS, fundedBalanceBlock, botWirePlan } from "./funded-tiers";
import { licenseLimit, isPaidBotSub } from "./mt5-licenses";
import { strategyTier, dailyLimitSeconds } from "./free-plan";
import { getPlanCapabilities } from "./plan-entitlements";
const expected = [
  ["pro", 2500, 229, 22.9, 1], ["elite", 10000, 449, 44.9, 1.5],
  ["ultra", 50000, 799, 79.9, 2], ["premium", 100000, 1299, 129.9, 2], ["vip", 400000, 2499, 249.9, 2],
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
  for (const id of ["premium","vip"]) {
    assert.equal(botWirePlan(id), "ultra");
    assert.equal(licenseLimit(id), 4);
    assert.equal(isPaidBotSub({ plan_id:id,status:"active",is_trial:false,current_period_end:null }), true);
    assert.equal(dailyLimitSeconds(strategyTier("paid",id)), null);
    assert.equal(getPlanCapabilities(id).primaryAnalysis,true);
    assert.equal(evaluatePlanAccess({ plan_id:id,status:"active",is_trial:false,current_period_end:null,trial_ends_at:null }).allowed,true);
  }
  assert.equal(botWirePlan("pro"),"pro");
});
