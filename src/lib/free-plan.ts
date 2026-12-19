/**
 * Free plan and the daily Terminal time for the paid indicators (Fresh sweep, Swing price
 * action, Zone + FVG). The database (`start_signup_trial()` at sign-up and the hourly
 * `process_free_monthly_credit()`) must use the same credit amount.
 */
export const FREE_PLAN_CREDIT_USD = 35;
export const FREE_PLAN_CREDIT_DAYS = 30;
/** Active API keys on Free (DB `plans.extension_key_limit` for `free` must match). */
export const FREE_PLAN_API_KEYS = 1;
/** Active API keys per plan (DB `plans.extension_key_limit` must match). */
export const PLAN_API_KEYS = { free: FREE_PLAN_API_KEYS, pro: 5, elite: 7, ultra: 9, premium: 9, vip: 9 } as const;

export type StrategyTier = "free" | "pro" | "elite" | "ultra" | "premium" | "vip" | "unlimited";

/** Hours a day the paid Terminal indicators stay on, per plan (UTC day). 24 = no limit. */
export const TERMINAL_DAILY_HOURS: Record<Exclude<StrategyTier, "unlimited">, number> = {
  free: 2,
  pro: 10,
  elite: 18,
  ultra: 24,
  premium: 24,
  vip: 24,
};

/** Plan tier for the Terminal time: admins have no limit, a running trial counts as Pro. */
export function strategyTier(reason: string | null | undefined, planId: string | null | undefined): StrategyTier {
  if (reason === "admin") return "unlimited";
  const plan = String(planId || "").toLowerCase();
  if (reason === "paid" || reason === "founding" || reason === "trial") {
    return plan === "elite" || plan === "ultra" || plan === "premium" || plan === "vip" ? plan : "pro";
  }
  return "free";
}

/** Daily limit in seconds, or null when the tier has no limit. */
export function dailyLimitSeconds(tier: StrategyTier): number | null {
  if (tier === "unlimited") return null;
  const hours = TERMINAL_DAILY_HOURS[tier];
  return tier === "ultra" || tier === "premium" || tier === "vip" ? null : hours * 3600;
}

/** Seconds left today (null = no limit). */
export function strategySecondsLeft(tier: StrategyTier, usedSeconds: number): number | null {
  const limit = dailyLimitSeconds(tier);
  if (limit === null) return null;
  return Math.max(0, limit - Math.max(0, Math.floor(Number(usedSeconds) || 0)));
}
