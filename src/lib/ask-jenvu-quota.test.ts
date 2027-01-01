import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { askQuotaDecision, ASK_JENVU_LIMITS as L } from "./ask-jenvu-quota";

describe("Ask Jenvu daily allowances", () => {
  it("a visitor address is allowed up to its daily limit, then blocked", () => {
    assert.equal(askQuotaDecision(false, L.visitorPerDay, 1).allowed, true);
    assert.equal(askQuotaDecision(false, L.visitorPerDay + 1, 1).allowed, false);
  });
  it("all visitors together cannot exceed the site-wide daily limit", () => {
    assert.equal(askQuotaDecision(false, 1, L.allVisitorsPerDay).allowed, true);
    assert.equal(askQuotaDecision(false, 1, L.allVisitorsPerDay + 1).allowed, false);
  });
  it("visitors are blocked when the counter is unavailable; accounts are not", () => {
    assert.equal(askQuotaDecision(false, null, 1).allowed, false);
    assert.equal(askQuotaDecision(false, 1, null).allowed, false);
    assert.equal(askQuotaDecision(true, null).allowed, true);
  });
  it("a signed-in account has its own daily limit", () => {
    assert.equal(askQuotaDecision(true, L.accountPerDay).allowed, true);
    assert.equal(askQuotaDecision(true, L.accountPerDay + 1).allowed, false);
  });
});
