import { it } from "node:test";
import assert from "node:assert/strict";
import { BOT_DEFAULTS, botSettingsSchema, effectiveBotControls, botTargetUsd, botTargetPct, botNewsWindow, botCalendarCurrent, requireBotDbResult } from "./bot-controls";
import { botControlsFor } from "./bot-controls.server";
import { readBotAdmin, writeBotAdmin, writeBotLicense, writeCopierAdmin } from "./bot-controls-admin.server";

it("locked Ops cannot read controls or write global/individual commands", async () => {
  await assert.rejects(readBotAdmin(), /locked/);
  const {COPIER_DEFAULTS}=await import("./copier-settings");
  await assert.rejects(writeCopierAdmin({settings:COPIER_DEFAULTS,expected_updated_at:"2027-01-01T00:00:00Z"}),/locked/);
  await assert.rejects(writeBotAdmin({ settings: BOT_DEFAULTS, expected_updated_at: "2026-12-06T00:00:00Z" }), /locked/);
  await assert.rejects(writeBotLicense({ license_id: "id", admin_halt: true, close_positions: true }), /locked/);
});

it("paid caps use day-start balance: Pro 1%, Elite 1.5%, Ultra 2%", () => {
  assert.equal(botTargetUsd("pro", 2500, BOT_DEFAULTS), 25);
  assert.equal(botTargetUsd("elite", 2500, BOT_DEFAULTS), 37.5);
  assert.equal(botTargetUsd("ultra", 2500, BOT_DEFAULTS), 50);
  assert.equal(botTargetUsd("pro", 10000, BOT_DEFAULTS), 100);
});
it("Free retains its existing dollar rule", () => {
  assert.equal(botTargetPct("free", BOT_DEFAULTS), 0);
  assert.equal(botTargetUsd("free", 2500, BOT_DEFAULTS), 5);
});
it("global pause overrides an individual resume", () => {
  assert.equal(effectiveBotControls({ ...BOT_DEFAULTS, admin_halt: true }, { admin_halt: false, close_positions: false }).admin_halt, true);
});
it("individual close also blocks entries, without affecting other licenses", () => {
  assert.equal(effectiveBotControls(BOT_DEFAULTS, { admin_halt: false, close_positions: true }).admin_halt, true);
  assert.equal(effectiveBotControls(BOT_DEFAULTS).admin_halt, false);
});
it("bounded remote settings cannot raise the approved SL or risk maximums", () => {
  for (const settings of [{ gold_max_sl: 6.6 }, { btc_max_sl: 351 }, { eur_max_sl_pips: 19 }, { eur_risk_pct: 1.6 }, { loss_guard_pct: 4.6 }]) {
    assert.equal(botSettingsSchema.safeParse({ ...BOT_DEFAULTS, ...settings }).success, false);
  }
});
it("database operation errors refuse a usable reply", () => {
  assert.throws(() => requireBotDbResult({ data: null, error: new Error("offline") }), /unavailable/);
  assert.equal(requireBotDbResult({ data: null, error: null }), null);
});
it("news feed must be nonempty, valid and cover the current UTC week", () => {
  const now = Date.parse("2026-12-06T12:00:00Z");
  assert.equal(botCalendarCurrent([], now), false);
  assert.equal(botCalendarCurrent([{ date: "bad" }], now), false);
  assert.equal(botCalendarCurrent([{ date: "2026-11-27T12:00:00Z" }], now), false);
  assert.equal(botCalendarCurrent([{ date: "2026-12-04T12:00:00Z" }], now), true);
  assert.equal(botCalendarCurrent([{ date: "2026-12-04T12:00:00Z" }], Date.parse("2026-12-07T00:00:00Z")), false);
});
it("high-impact blackout uses 45 minutes before and 30 minutes after", () => {
  const release = Date.parse("2026-12-04T13:30:00Z");
  const result = botNewsWindow([{ date: new Date(release).toISOString(), country: "USD", impact: "High" }], "BTCUSD", release);
  assert.equal(result.news_block_from, (release - 45 * 60000) / 1000);
  assert.equal(result.news_block_until, (release + 30 * 60000) / 1000);
});
it("failed settings or license-control reads never enable the bot", async () => {
  const db = (failTable: string) => ({ from: (table: string) => {
    const result = { data: table === "bot_remote_settings" ? { id: 1, updated_at: "now", ...BOT_DEFAULTS, news_shield: false } : table === "mt5_bot_reports" ? { balance: 2500, updated_at: new Date().toISOString() } : null, error: table === failTable ? new Error("offline") : null };
    const chain = { select: () => chain, eq: () => chain, order: () => chain, limit: () => chain, single: async () => result, maybeSingle: async () => result };
    return chain;
  } });
  await assert.rejects(botControlsFor(db("bot_remote_settings"), "id", "pro", "BTCUSD"), /unavailable/);
  await assert.rejects(botControlsFor(db("bot_license_controls"), "id", "pro", "BTCUSD"), /unavailable/);
  const result = await botControlsFor(db("none"), "id", "pro", "BTCUSD");
  assert.equal(result.daily_target_pct, 1);
  assert.equal(result.btc_weekends, true);
});
it("Premium and VIP retain the confirmed 2% cap and respond to Ultra safety tightening", () => {
  assert.equal(botTargetPct("premium", BOT_DEFAULTS), 2);
  assert.equal(botTargetPct("vip", BOT_DEFAULTS), 2);
  assert.equal(botTargetPct("vip", { ...BOT_DEFAULTS, ultra_target_pct: 1 }), 1);
});
it("account capacity and missing fresh reports pause entries without closing owned positions", async () => {
  const db = (balance: number | null, updatedAt: string) => ({ from: (table: string) => {
    const result = { data: table === "bot_remote_settings" ? { id: 1, updated_at: "now", ...BOT_DEFAULTS, news_shield: false } : table === "mt5_bot_reports" && balance !== null ? { balance, updated_at: updatedAt } : null, error: null };
    const chain = { select: () => chain, eq: () => chain, order: () => chain, limit: () => chain, single: async () => result, maybeSingle: async () => result };
    return chain;
  } });
  for (const [balance, updatedAt, expected] of [[10001,new Date().toISOString(),"account_capacity"],[null,new Date().toISOString(),"balance_unavailable"],[2500,new Date(Date.now()-180000).toISOString(),"balance_unavailable"]] as const) {
    const result = await botControlsFor(db(balance,updatedAt),"license","pro","BTCUSD");
    assert.equal(result.capacity_block,expected);
    assert.equal(result.admin_halt,true);
    assert.equal(result.close_positions,false);
  }
});
