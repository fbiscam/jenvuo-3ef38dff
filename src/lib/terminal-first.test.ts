import { it } from "node:test";
import assert from "node:assert/strict";
import { newsPairsForPlan } from "./news-entitlements";
import { PAID_PLAN_IDS, planOrderCovers, isPurchasablePlanId } from "./plan-pricing";
import { botDistributionAllowed } from "./bot-retirement";
it("only Terminal is sold while historical Pro/Elite orders remain eligible", () => {
  assert.deepEqual(PAID_PLAN_IDS, ["ultra"]);
  assert.equal(planOrderCovers({ planId: "pro", payUsd: 29 }), true);
  assert.equal(planOrderCovers({ planId: "elite", payUsd: 49 }), true);
  for (const planId of ["pro", "elite", "premium", "vip"]) assert.equal(isPurchasablePlanId(planId), false);
});
it("Pro news is Gold only", () => assert.deepEqual(newsPairsForPlan("pro",true),["XAUUSD"]));
it("Elite news is Gold and Bitcoin", () => assert.deepEqual(newsPairsForPlan("elite",true),["XAUUSD","BTCUSD"]));
it("Ultra news includes all three pairs", () => assert.deepEqual(newsPairsForPlan("ultra",true),["XAUUSD","BTCUSD","EURUSD"]));
it("unpaid or expired accounts receive no paid news", () => { assert.deepEqual(newsPairsForPlan("pro",false),[]); assert.deepEqual(newsPairsForPlan("free",true),[]); });
it("bot distribution is restored; eligibility and verified release gates remain separate", () => assert.equal(botDistributionAllowed(),true));
