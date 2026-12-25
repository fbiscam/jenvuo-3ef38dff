import { it } from "node:test";
import assert from "node:assert/strict";
import { marketSession } from "./market-session";
import { goldHistoryEndMs } from "./chart/gold-feed-policy";
it("Christmas closes Gold and FX with the correct reason, not Bitcoin", () => {
  for (const asset of ["XAUUSD", "EURUSD"]) assert.deepEqual(marketSession(new Date("2026-12-25T11:00:00Z"), asset), { closed: true, holiday: true, reason: "Christmas Day" });
  assert.equal(marketSession(new Date("2026-12-25T11:00:00Z"), "BTCUSD").closed, false);
});
it("Christmas Eve Gold closes earlier than FX", () => {
  const date = new Date("2026-12-24T18:44:00Z");
  assert.equal(marketSession(date, "XAUUSD").holiday, true);
  assert.equal(marketSession(date, "EURUSD").closed, false);
  assert.equal(marketSession(new Date("2026-12-24T21:59:00Z"), "EURUSD").holiday, true);
});
it("New Year's Day closes Gold/FX and retains 24/7 Bitcoin", () => {
  assert.equal(marketSession(new Date("2027-01-01T12:00:00Z"), "XAUUSD").reason, "New Year's Day");
  assert.equal(marketSession(new Date("2027-01-01T12:00:00Z"), "BTCUSD").closed, false);
});
it("US bank holidays do not imply FX closure; Gold reopens at the published time", () => {
  assert.equal(marketSession(new Date("2027-01-18T19:30:00Z"), "EURUSD").closed, false);
  assert.equal(marketSession(new Date("2027-01-18T19:30:00Z"), "XAUUSD").closed, true);
  assert.equal(marketSession(new Date("2027-01-18T23:01:00Z"), "XAUUSD").closed, false);
});
it("Christmas history ends before the holiday rather than requesting only proxy holiday candles", () => {
  const end = goldHistoryEndMs(Date.parse("2026-12-25T11:00:00Z"));
  assert.ok(end !== undefined);
  assert.equal(marketSession(new Date(end), "XAUUSD").closed, false);
});

it("Good Friday closes Gold, not FX or Bitcoin", () => {
  const now = new Date("2026-04-03T12:00:00Z");
  assert.equal(marketSession(now, "XAUUSD").reason, "Good Friday");
  assert.equal(marketSession(now, "EURUSD").closed, false);
  assert.equal(marketSession(now, "BTCUSD").closed, false);
});
it("dated US holidays honor Gold early-close and reopen without closing FX", () => {
  const now = new Date("2026-05-25T18:30:00Z");
  assert.equal(marketSession(now, "XAUUSD").reason, "Memorial Day");
  assert.equal(marketSession(now, "EURUSD").closed, false);
  assert.equal(marketSession(new Date("2026-05-25T22:05:00Z"), "XAUUSD").closed, false);
});
