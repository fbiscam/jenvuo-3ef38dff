import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { accountAccessFor, isExpiryOpenPath } from "./account-access";

const now = Date.parse("2026-12-22T06:00:00Z");
const live = { plan_id: "ultra", status: "active", current_period_end: new Date(now + 1000).toISOString() };
describe("plan expiry product lock", () => {
  it("locks exactly at the paid deadline", () => {
    assert.equal(accountAccessFor(live, now).expired, false);
    assert.equal(accountAccessFor(live, now + 1000).expired, true);
  });
  it("locks after the expiry job moves a purchased plan to Free", () => {
    assert.equal(accountAccessFor({ plan_id: "free", lapsed_plan_id: "ultra", lapsed_at: new Date(now).toISOString() }, now).expired, true);
  });
  it("an approved renewal unlocks even with old lapse history", () => {
    assert.equal(accountAccessFor({ ...live, lapsed_plan_id: "ultra", lapsed_at: new Date(now - 1000).toISOString() }, now).expired, false);
  });
  it("Founding access ends at the trial deadline, not the paid period", () => {
    assert.equal(accountAccessFor({ ...live, is_trial: true, trial_ends_at: new Date(now).toISOString() }, now).expired, true);
  });
  it("keeps an expired trial locked after the existing expiry RPC converts it to cancelled Free", () => {
    assert.equal(accountAccessFor({ plan_id: "free", status: "cancelled", current_period_end: new Date(now).toISOString() }, now).expired, true);
  });
  it("does not revoke new Free accounts", () => {
    assert.equal(accountAccessFor(null, now).expired, false);
    assert.equal(accountAccessFor({ plan_id: "free", status: "active" }, now).expired, false);
  });
  it("keeps settings/payment open but locks every product page", () => {
    for (const p of ["settings", "profile", "security", "billing", "pay"]) assert.equal(isExpiryOpenPath(`/dashboard/${p}`), true);
    for (const p of ["chat", "terminal", "images", "api", "models", "code", "news", "students"]) assert.equal(isExpiryOpenPath(`/dashboard/${p}`), false);
  });
});
it("credit and Free cannot substitute for an active product plan",()=>{for(const row of [null,{plan_id:"free",status:"active"},{plan_id:"ultra",status:"active"},{plan_id:"ultra",status:"cancelled",current_period_end:live.current_period_end}])assert.equal(accountAccessFor(row,now).planActive,false);});
