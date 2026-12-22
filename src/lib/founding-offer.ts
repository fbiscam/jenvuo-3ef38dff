import { FOUNDING_API_CREDIT } from "@/lib/plan-pricing";
/** Founding Program offer, shared by the site copy and the trial-length checks. */
/** Plans an applicant can pick; there is one current Terminal offer. */
export const FOUNDING_PLANS = ["ultra"] as const;
export type FoundingPlan = (typeof FOUNDING_PLANS)[number];
export const FOUNDING_PLAN: FoundingPlan = "ultra";
export const FOUNDING_MONTHS = 1;
export const FOUNDING_PLAN_DAYS = 30;
/** Founding members get only their current plan's API credit, not a separate bonus. */
export function foundingCreditFor(plan: string | null | undefined): number {
  return FOUNDING_API_CREDIT.ultra;
}
/** Current credit amounts for copy that doesn't know the member's plan. */
export const FOUNDING_CREDIT_LABEL = `$${FOUNDING_API_CREDIT.ultra}`;
/** Founding credit ends together with the Founding plan. */
export const FOUNDING_CREDIT_DAYS = 30;
export const FOUNDING_ID_DAYS = 2;
/** Credit from plans, top-ups, the free trial and Founding lasts this long from each grant. */
export const CREDIT_LOT_DAYS = 30;

const DAY = 86400000;

/** The Founding plan granted for a current single Terminal tier. */
export function foundingPlanFor(requested: string | null | undefined): FoundingPlan {
  return "ultra";
}

/** When the founding plan ends, counted from the approval date. */
export function foundingTrialEnd(approvedAt: Date): Date {
  return new Date(approvedAt.getTime() + FOUNDING_PLAN_DAYS * DAY);
}

/** When the founding credit expires, counted from the approval date. */
export function foundingCreditEnd(approvedAt: Date): Date {
  return new Date(approvedAt.getTime() + FOUNDING_CREDIT_DAYS * DAY);
}

/** Expiry for a credit grant (mirrors the database rule: 30 days for every grant). */
export function creditLotExpiry(grantedAt: Date, _reason: string): Date {
  return new Date(grantedAt.getTime() + CREDIT_LOT_DAYS * DAY);
}
