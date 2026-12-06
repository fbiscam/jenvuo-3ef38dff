import { PLAN_API_CREDIT } from "@/lib/plan-pricing";
import { PLAN_API_KEYS } from "@/lib/free-plan";

export type PaidPlanId = import("./funded-tiers").FundedTierId;

/** Billing plan bullets for the active monthly funded tier. */
export function planFeatures(plan: PaidPlanId, _withBot = true): string[] {
  return [
    "Terminal paid strategies",
    "JX Bot (MT5)",
    "News",
    `$${PLAN_API_CREDIT[plan]} API credit`,
    `${PLAN_API_KEYS[plan]} API keys`,
  ];
}
