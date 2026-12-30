import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { cleanBotTarget, reportDayProfit, reportDayStart, countIpLicenses, dailyTarget, evaluateIpLicense, isGoldBotSymbol, licenseLimit, newLicenseKey, LICENSE_KEY_RE } from "./mt5-licenses";

const key = "JENV-ABCD-EFGH-JKLM-NPQR";
const paid = (plan: string) => ({ plan_id: plan, status: "active", is_trial: false, current_period_end: "2099-01-01T00:00:00Z" });
const lic = { mt5_account: "203.0.113.25#12345678", revoked_at: null };
const IP = "203.0.113.25";

describe("mt5 licenses", () => {
  it("base daily targets are $5 / $10 / $20 per $2,500", () => {
    expect(dailyTarget("pro")).toBe(5);
    expect(dailyTarget("elite")).toBe(10);
    expect(dailyTarget("ultra")).toBe(20);
  });
  it("Bot Usage includes Gold symbols and excludes other markets", () => {
    expect(isGoldBotSymbol("XAUUSD")).toBe(true);
    expect(isGoldBotSymbol("XAUUSDm")).toBe(true);
    expect(isGoldBotSymbol("GOLD")).toBe(true);
    expect(isGoldBotSymbol("EURUSD")).toBe(false);
    expect(isGoldBotSymbol("BTCUSD")).toBe(false);
    expect(isGoldBotSymbol("")).toBe(false);
  });
  it("license limits: each paid tier 2 IPs, Free 0", () => {
    expect(licenseLimit("pro")).toBe(2);
    expect(licenseLimit("elite")).toBe(2);
    expect(licenseLimit("ultra")).toBe(2);
    expect(licenseLimit("free")).toBe(0);
    expect(licenseLimit("none")).toBe(0);
  });
  it("Pro allows a second active IP but blocks a third", () => {
    const first = [{ mt5_account: IP, revoked_at: null }];
    expect(countIpLicenses(first)).toBe(1);
    expect(countIpLicenses(first) < licenseLimit("pro")).toBe(true);
    const second = [...first, { mt5_account: "198.51.100.7#87654321", revoked_at: null }];
    expect(countIpLicenses(second)).toBe(2);
    expect(countIpLicenses(second) < licenseLimit("pro")).toBe(false);
  });
  it("a Pro legacy account-only license leaves its IP slot available", () => {
    const legacy = [{ mt5_account: "12345678", revoked_at: null }];
    expect(countIpLicenses(legacy)).toBe(0);
    expect(countIpLicenses(legacy) < licenseLimit("pro")).toBe(true);
    const migrated = [{ ...legacy[0], mt5_account: IP }, { mt5_account: "198.51.100.7", revoked_at: null }];
    expect(countIpLicenses(migrated)).toBe(2);
    expect(countIpLicenses(migrated) < licenseLimit("pro")).toBe(false);
  });
  it("counts IP-only and account-bound IPs, but not revoked or empty rows", () => {
    expect(countIpLicenses([
      { mt5_account: IP, revoked_at: null },
      { mt5_account: "198.51.100.7#12345678", revoked_at: null },
      { mt5_account: "192.0.2.1", revoked_at: "2026-10-01T00:00:00Z" },
      { mt5_account: null, revoked_at: null },
      { mt5_account: "12345678", revoked_at: null },
    ])).toBe(2);
  });
  it("valid IP on paid plan returns targets", () => {
    const r = evaluateIpLicense(IP, IP, "12345678", lic, paid("elite"));
    expect(r.valid && [r.plan, r.daily_target, r.monthly_target]).toEqual(["elite", 10, 200]);
  });
  it("rejects when the bot's real IP differs from the entered IP", () => {
    expect(evaluateIpLicense(IP, "198.51.100.7", "12345678", lic, paid("pro"))).toEqual({ valid: false, reason: "ip_mismatch" });
  });
  it("1 IP = 1 MT5 account: first account locks in, others are rejected", () => {
    const first = evaluateIpLicense(IP, IP, "111", { mt5_account: IP, revoked_at: null }, paid("pro"));
    expect(first.valid && first.bind).toBe(true);
    expect(evaluateIpLicense(IP, IP, "222", lic, paid("pro"))).toEqual({ valid: false, reason: "account_mismatch" });
  });
  it("Free, trial and expired accounts cannot validate Bot access", () => {
    for (const sub of [{ plan_id: "free", status: "active", is_trial: false, current_period_end: null }, { ...paid("pro"), is_trial: true }, { ...paid("pro"), current_period_end: "2000-01-01T00:00:00Z" }]) {
      expect(evaluateIpLicense(IP, IP, "12345678", lic, sub)).toEqual({ valid: false, reason: "no_plan" });
    }
    expect(licenseLimit("free")).toBe(0);
    expect(evaluateIpLicense(IP, IP, "12345678", lic, null)).toEqual({ valid: false, reason: "no_plan" });
  });
  it("every paid plan runs its tier, even one once sold without the bot", () => {
    const r = evaluateIpLicense(IP, IP, "12345678", lic, { ...paid("elite"), bot_included: false });
    expect(r.valid && r.plan).toBe("elite");
  });
  it("a Founding flag cannot unlock a trial Bot", () => {
    const f = evaluateIpLicense(IP, IP, "12345678", lic, { ...paid("elite"), is_trial: true }, Date.now(), true);
    expect(f).toEqual({ valid: false, reason: "no_plan" });
  });
  it("malformed and revoked", () => {
    expect(evaluateIpLicense("bad", IP, "1", lic, paid("pro"))).toEqual({ valid: false, reason: "malformed" });
    expect(evaluateIpLicense(IP, IP, "12345678", { ...lic, revoked_at: "x" }, paid("pro"))).toEqual({ valid: false, reason: "revoked" });
  });
  it("generates keys in the bot's format", () => {
    expect(LICENSE_KEY_RE.test(newLicenseKey())).toBe(true);
  });
});

import { sharedTargetStatus } from "./mt5-licenses";
describe("daily target per license", () => {
  it("an Ultra account stops at its own $150, not before", () => {
    expect(sharedTargetStatus(150, [149]).stop).toBe(false);
    expect(sharedTargetStatus(150, [150]).stop).toBe(true);
  });
  it("stays stopped for the day once hit, even if profit dips", () => {
    expect(sharedTargetStatus(150, [120], true).stop).toBe(true);
  });
});

import { sessionStep, sessionEndCause } from "./mt5-licenses";
describe("bot on/off sessions", () => {
  const t = Date.parse("2026-10-26T10:00:00Z");
  const seen = (ms: number) => ({ last_seen_at: new Date(t - ms).toISOString(), ended_at: null, end_reason: null });
  it("a report within 3 minutes extends the session, a later one starts a new one", () => {
    expect(sessionStep(seen(60_000), t)).toBe("extend");
    expect(sessionStep(seen(4 * 60_000), t)).toBe("new");
    expect(sessionStep(seen(10_000), t, "start")).toBe("new");
  });
  it("silent stop = PC/internet, removed from chart = user, bad license = bot", () => {
    expect(sessionEndCause(seen(10 * 60_000), t).by).toBe("pc");
    expect(sessionEndCause({ ...seen(0), ended_at: new Date(t).toISOString(), end_reason: "remove" }, t).by).toBe("you");
    expect(sessionEndCause({ ...seen(0), ended_at: new Date(t).toISOString(), end_reason: "license" }, t).by).toBe("bot");
    expect(sessionEndCause(seen(30_000), t).label).toBe("Running");
  });
});

describe('owner follows plan target', () => {
  it('owner and other accounts use the same legacy plan target', async () => {
    const { targetsFor, evaluateIpLicense } = await import('./mt5-licenses')
    expect(targetsFor('ultra', '5af751fb-de3b-4a24-aefd-aed53ef44378').daily).toBe(20)
    expect(targetsFor('ultra', 'someone-else').daily).toBe(20)
    const r = evaluateIpLicense('203.0.113.25', '203.0.113.25', '12345', { mt5_account: '203.0.113.25#12345', revoked_at: null, user_id: '5af751fb-de3b-4a24-aefd-aed53ef44378' }, { plan_id: 'ultra', status: 'active', is_trial: false, current_period_end: null })
    expect(r.valid && r.daily_target).toBe(20)
  })
})

describe("delete bot account", () => {
  it("blocks accounts live on a JX Bot license or running, allows old ones", async () => {
    const { botAccountDeleteBlock } = await import("./mt5-licenses");
    const now = Date.parse("2026-10-30T05:00:00Z");
    const old = new Date(now - 60 * 60_000).toISOString();
    const lic = [
      { id: "a", mt5_account: "203.0.113.25#111", revoked_at: null },
      { id: "b", mt5_account: "203.0.113.26", revoked_at: null },
      { id: "c", mt5_account: "203.0.113.27#333", revoked_at: "2026-10-01T00:00:00Z" },
    ];
    const rep = [
      { license_id: "a", mt5_account: "111", updated_at: old },
      { license_id: "b", mt5_account: "222", updated_at: old },
      { license_id: "gone", mt5_account: "444", updated_at: old },
      { license_id: "gone", mt5_account: "555", updated_at: new Date(now - 30_000).toISOString() },
    ];
    expect(botAccountDeleteBlock("111", lic, rep, [], now)).toBe("live_license");
    expect(botAccountDeleteBlock("222", lic, rep, [], now)).toBe("live_license");
    expect(botAccountDeleteBlock("333", lic, rep, [], now)).toBe(null);
    expect(botAccountDeleteBlock("444", lic, rep, [], now)).toBe(null);
    expect(botAccountDeleteBlock("555", lic, rep, [], now)).toBe("running");
    expect(botAccountDeleteBlock("444", lic, rep, [{ mt5_account: "444", last_seen_at: new Date(now - 10_000).toISOString(), ended_at: null }], now)).toBe("running");
    // A stale session left open (PC turned off) does not lock the account.
    expect(botAccountDeleteBlock("444", lic, rep, [{ mt5_account: "444", last_seen_at: old, ended_at: null }], now)).toBe(null);
  });

  it("only the IP-linked account is locked when 2 IPs share one account", async () => {
    const { botAccountDeleteBlock } = await import("./mt5-licenses");
    const now = Date.parse("2026-10-30T05:00:00Z");
    const old = new Date(now - 24 * 60 * 60_000).toISOString();
    const lic = [
      { id: "x", mt5_account: "18.116.15.28#474818470", revoked_at: null },
      { id: "y", mt5_account: "153.117.68.156#474818470", revoked_at: null },
    ];
    const rep = ["472966321", "474790077", "474800884", "474820178", "474821288"].map((a, i) => ({ license_id: `old${i}`, mt5_account: a, updated_at: old }));
    expect(botAccountDeleteBlock("474818470", lic, rep, [], now)).toBe("live_license");
    for (const a of ["472966321", "474790077", "474800884", "474820178", "474821288"]) expect(botAccountDeleteBlock(a, lic, rep, [], now)).toBe(null);
  });
});

import { botAccountDeleteBlock as _bdb } from "./mt5-licenses";
it("IP-only license locks only its most recent account", () => {
  const lic = [{ id: "L1", mt5_account: "1.2.3.4", revoked_at: null }];
  const old = new Date(Date.now() - 86400000).toISOString();
  const newer = new Date(Date.now() - 3600000).toISOString();
  const reps = [{ license_id: "L1", mt5_account: "111", updated_at: old }, { license_id: "L1", mt5_account: "222", updated_at: newer }];
  expect(_bdb("222", lic, reps, [])).toBe("live_license");
  expect(_bdb("111", lic, reps, [])).toBe(null);
});

import { DAILY_TARGET_USD, dailyStopFor } from "./mt5-licenses";
describe("Free JX Bot daily stop", () => {
  it("stops at $5 up to $2,500 and scales above it", () => {
    expect(dailyStopFor("free", 105, 5).stop).toBe(true);
    expect(dailyStopFor("free", 104.99, 4.99).stop).toBe(false);
    expect(dailyStopFor("free", 5005, 5).target).toBe(10);
  });
  it("allows no registered IP on Free", () => {
    const licenses = [{ mt5_account: IP, revoked_at: null }];
    expect(licenseLimit("free")).toBe(0);
    expect(countIpLicenses(licenses) < licenseLimit("free")).toBe(false);
    expect(countIpLicenses([]) < licenseLimit("free")).toBe(false);
  });
});
describe("fixed USD daily target per $2,500 and drawdown", () => {
  it("Pro $5, Elite $10, Ultra $20 at $2,500", () => {
    expect(DAILY_TARGET_USD.pro).toBe(5);
    expect(dailyStopFor("pro", 2500, 0).target).toBe(5);
    expect(dailyStopFor("elite", 2500, 0).target).toBe(10);
    expect(dailyStopFor("ultra", 2500, 0).target).toBe(20);
  });
  it("small accounts keep the base target", () => {
    expect(dailyStopFor("elite", 100, 0).target).toBe(10);
    expect(dailyStopFor("ultra", 1000, 0).target).toBe(20);
  });
  it("larger accounts scale proportionally", () => {
    expect(dailyStopFor("pro", 5000, 0).target).toBe(10);
    expect(dailyStopFor("ultra", 7500, 0).target).toBe(60);
  });
  it("stops at target using start balance (balance − today's profit)", () => {
    expect(dailyStopFor("pro", 2505, 5).stop).toBe(true);
    expect(dailyStopFor("pro", 2504, 4).stop).toBe(false);
  });
  it("stops at 4.7% drawdown", () => {
    expect(dailyStopFor("ultra", 2382.5, -117.5).reason).toBe("drawdown");
  });
});

describe("bot daily profit (UTC day, closed balance)", () => {
  it("keeps the day's start balance after the broker's midnight reset", () => {
    // 11 Nov: day began at 2528.80; after broker rollover the EA reports -26.39 but the saved start stays.
    const start = reportDayStart(2528.8, 2498.56, 2577.53, -26.39);
    expect(start).toBe(2528.8);
    expect(reportDayProfit(2602.36, start)).toBe(73.56);
  });
  it("starts a new day at the previous day's closing balance", () => {
    expect(reportDayStart(null, 2602.36, 2666.45, 62.53)).toBe(2602.36);
    expect(reportDayProfit(2666.45, 2602.36)).toBe(64.09);
  });
  it("first ever day starts at equity minus the EA's profit", () => {
    expect(reportDayStart(null, null, 2496.16, -3.84)).toBe(2500);
  });
});

import { peakDrawdown } from "./mt5-licenses";

describe("daily drawdown from the day's peak closed balance", () => {
  it("counts the 4.7% from start + closed profit (12 Nov: start 2602.36, closed 2679.06)", () => {
    const d = peakDrawdown(2602.36, null, 2679.06, 2600);
    expect(d.peak).toBe(2679.06);
    expect(d.limit).toBe(125.92);
    expect(d.floor).toBe(2553.14);
    expect(d.hit).toBe(false);
    expect(peakDrawdown(2602.36, null, 2679.06, 2553.14).hit).toBe(true);
  });
  it("keeps the day's peak after a later losing close", () => {
    expect(peakDrawdown(2602.36, 2679.06, 2650, 2560).peak).toBe(2679.06);
    expect(peakDrawdown(2602.36, 2679.06, 2650, 2550).hit).toBe(true);
  });
  it("never measures below the start balance", () => {
    const d = peakDrawdown(2500, null, 2450, 2382.5);
    expect(d.peak).toBe(2500);
    expect(d.hit).toBe(true);
    expect(peakDrawdown(2500, null, 2450, 2390).hit).toBe(false);
  });
});

for (const plan of ["premium", "vip"] as const) {
  it(`${plan} allows two IPs, not a third`, () => {
    expect(licenseLimit(plan)).toBe(2);
    expect(1 < licenseLimit(plan)).toBe(true);
    expect(2 < licenseLimit(plan)).toBe(false);
  });
}

it("clean engine Pro keeps 1% rather than the legacy $5 stop", () => {
  expect(cleanBotTarget("pro", 2500).target).toBe(25);
});
it("clean engine Elite keeps 1.5%", () => {
  expect(cleanBotTarget("elite", 2500).target).toBe(37.5);
});
it("clean engine upper paid tiers keep 2%", () => {
  for (const plan of ["ultra", "premium", "vip"] as const) expect(cleanBotTarget(plan, 2500).target).toBe(50);
});
it("clean engine Free retains its dollar rule", () => {
  expect(cleanBotTarget("free", 2500).target).toBe(5);
  expect(cleanBotTarget("free", 5000).target).toBe(10);
  expect(cleanBotTarget("free", 2500).pct).toBe(0);
});

it("validation permits only the oldest two active IPs, including legacy over-cap records", async () => {
  const { withinBotIpCap } = await import('./mt5-licenses');
  const rows=[{id:'first'},{id:'second'},{id:'third'}];
  expect(withinBotIpCap(rows,'first')).toBe(true);
  expect(withinBotIpCap(rows,'second')).toBe(true);
  expect(withinBotIpCap(rows,'third')).toBe(false);
  expect(withinBotIpCap([],'first')).toBe(false);
});
