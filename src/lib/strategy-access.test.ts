import { describe, it as test } from "node:test";
import { expect } from "./chart/test-expect";
import { cachedAccessAllowed, evaluateStrategyAccess } from "./strategy-access";
import { FREE_PLAN_API_KEYS, FREE_PLAN_CREDIT_USD, TERMINAL_DAILY_HOURS } from "./free-plan";

const H = 3600;

describe("Terminal paid indicators: hours per day by plan", () => {
  test("plan hours are Free 2, Pro 10, Elite 18, Ultra 24", () => {
    expect(TERMINAL_DAILY_HOURS).toEqual({ free: 2, pro: 10, elite: 18, ultra: 24, premium: 24, vip: 24 });
  });

  test("Free account gets them until 2 hours are used", () => {
    expect(evaluateStrategyAccess({ allowed: false, reason: "no_plan" }, "free", 0)).toEqual({ allowed: true, reason: "free", tier: "free", secondsLeft: 2 * H });
    expect(evaluateStrategyAccess({ allowed: false, reason: "no_plan" }, "free", 2 * H - 60).allowed).toBe(true);
  });

  test("Free account locks after 2 hours", () => {
    expect(evaluateStrategyAccess({ allowed: false, reason: "no_plan" }, null, 2 * H)).toEqual({ allowed: false, reason: "time_used", tier: "free", secondsLeft: 0 });
  });

  test("Pro locks after 10 hours, not before", () => {
    expect(evaluateStrategyAccess({ allowed: true, reason: "paid" }, "pro", 10 * H - 1).allowed).toBe(true);
    expect(evaluateStrategyAccess({ allowed: true, reason: "paid" }, "pro", 10 * H).allowed).toBe(false);
  });

  test("Elite locks after 18 hours", () => {
    expect(evaluateStrategyAccess({ allowed: true, reason: "paid" }, "elite", 10 * H).allowed).toBe(true);
    expect(evaluateStrategyAccess({ allowed: true, reason: "paid" }, "elite", 18 * H).allowed).toBe(false);
  });

  test("Ultra has 24/7 access with no daily cap; admins remain unlimited", () => {
    expect(evaluateStrategyAccess({ allowed: true, reason: "paid" }, "ultra", 23 * H)).toEqual({ allowed: true, reason: "paid", tier: "ultra", secondsLeft: null });
    expect(evaluateStrategyAccess({ allowed: true, reason: "paid" }, "ultra", 240 * H).allowed).toBe(true);
    expect(evaluateStrategyAccess({ allowed: true, reason: "admin" }, "free", 30 * H).allowed).toBe(true);
  });

  test("ended trial falls back to Free hours", () => {
    expect(evaluateStrategyAccess({ allowed: false, reason: "trial_ended" }, "pro", 3 * H).allowed).toBe(false);
  });

  test("running trial counts as Pro (10 hours)", () => {
    expect(evaluateStrategyAccess({ allowed: true, reason: "trial" }, "pro", 5 * H).secondsLeft).toBe(5 * H);
  });
});

describe("Free plan", () => {
  test("$35 API credit and 1 API key", () => {
    expect(FREE_PLAN_CREDIT_USD).toBe(35);
    expect(FREE_PLAN_API_KEYS).toBe(1);
  });
});

describe("cachedAccessAllowed", () => {
  test("a failed refresh keeps a paid account with hours left unlocked", () => {
    expect(cachedAccessAllowed({ allowed: true })).toBe(true);
  });
  test("a used-up allowance stays locked", () => {
    expect(cachedAccessAllowed({ allowed: false })).toBe(false);
  });
  test("no server answer yet stays locked", () => {
    expect(cachedAccessAllowed(undefined)).toBe(false);
  });
});
