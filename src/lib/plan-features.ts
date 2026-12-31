import { PLAN_API_CREDIT } from "@/lib/plan-pricing";
import { PLAN_API_KEYS } from "@/lib/free-plan";

export type PaidPlanId = import("./funded-tiers").FundedTierId;

/** Billing plan bullets for the active monthly funded tier. */
export function planFeatures(plan: PaidPlanId, _withBot = true): string[] {
  return [
    "Terminal paid strategies",
    ...(plan === "ultra" ? ["24/7 Terminal · All indicators", "Gold M30 receiver · 2 IPs (release pending)"] : []),
    "Terminal AI desk",
    `News for ${plan === "pro" ? 1 : plan === "elite" ? 2 : 3} pair${plan === "pro" ? "" : "s"}`,
    `$${PLAN_API_CREDIT[plan]} API credit`,
    `${PLAN_API_KEYS[plan]} API keys`,
  ];
}
