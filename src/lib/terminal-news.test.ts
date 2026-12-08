import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { terminalNewsReminder } from "./terminal-news";
import { terminalFollowUps } from "./terminal-follow-ups";
const now = Date.parse("2026-12-08T12:00:00Z");
const event = (minutes: number) => ({ title: "Inflation release", country: "USD", impact: "High" as const, date: new Date(now + minutes * 60_000).toISOString(), minutesUntil: minutes });
describe("Terminal reminders", () => {
  it("starts at 30 minutes and excludes later events", () => { assert.ok(terminalNewsReminder([event(30)], now)?.includes("In 30 min")); assert.equal(terminalNewsReminder([event(31)], now), null); });
  it("shows release then removes it after five minutes", () => { assert.ok(terminalNewsReminder([event(0)], now)?.includes("Releasing now")); assert.equal(terminalNewsReminder([event(-5)], now), null); });
});
describe("Terminal related questions", () => {
  it("uses the chosen market for analysis and news", () => { assert.ok(terminalFollowUps("Analyze", "BTCUSD")[0]?.includes("BTC/USD")); assert.ok(terminalFollowUps("News", "EURUSD")[0]?.includes("EUR/USD")); });
  it("offers account questions for plan requests", () => { assert.equal(terminalFollowUps("Plan hours", "XAUUSD")[1], "When do my daily Terminal hours reset?"); });
});
