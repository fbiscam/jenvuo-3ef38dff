// Daily Ask Jenvu allowances. Visitors may ask without an account (owner's
// choice), so each visitor address and all visitors together are capped.
export const ASK_JENVU_LIMITS = {
  visitorPerDay: 20,
  allVisitorsPerDay: 1500,
  accountPerDay: 150,
  visitorMaxOutputTokens: 1500,
  accountMaxOutputTokens: 4000,
} as const;

export type AskQuotaDecision = { allowed: true } | { allowed: false; error: string };

export const ASK_VISITOR_LIMIT_ERROR =
  "You've reached today's free question limit. Sign in to keep asking, or come back tomorrow.";
export const ASK_ACCOUNT_LIMIT_ERROR = "You've reached today's Ask Jenvu limit. Please come back tomorrow.";
export const ASK_BUSY_ERROR = "Ask Jenvu is busy for visitors right now. Sign in to keep asking.";

/** Counts are the values after this request was recorded; null means the counter was unavailable. */
export function askQuotaDecision(
  signedIn: boolean,
  ownCount: number | null,
  allVisitorsCount: number | null = 0,
): AskQuotaDecision {
  if (signedIn) {
    // A counter outage must not lock paying accounts out of help.
    if (ownCount !== null && ownCount > ASK_JENVU_LIMITS.accountPerDay) return { allowed: false, error: ASK_ACCOUNT_LIMIT_ERROR };
    return { allowed: true };
  }
  // Visitors fail closed: no verified count, no paid AI call.
  if (ownCount === null || allVisitorsCount === null) return { allowed: false, error: ASK_BUSY_ERROR };
  if (ownCount > ASK_JENVU_LIMITS.visitorPerDay) return { allowed: false, error: ASK_VISITOR_LIMIT_ERROR };
  if (allVisitorsCount > ASK_JENVU_LIMITS.allVisitorsPerDay) return { allowed: false, error: ASK_BUSY_ERROR };
  return { allowed: true };
}
