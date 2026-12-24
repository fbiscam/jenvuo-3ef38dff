import { test } from "node:test";
import assert from "node:assert/strict";
import { accountAccessFor } from "./account-access";

test("an 'active' paid row whose period has ended is not an active plan", () => {
  const now = Date.parse("2026-12-24T00:00:00Z");
  const ended = { plan_id: "pro", status: "active", current_period_end: "2026-12-01T00:00:00Z" };
  const running = { ...ended, current_period_end: "2027-01-10T00:00:00Z" };
  assert.equal(accountAccessFor(ended, now).planActive, false);
  assert.equal(accountAccessFor(running, now).planActive, true);
});
