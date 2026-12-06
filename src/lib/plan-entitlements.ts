import { TOKEN_RATE_USD_PER_MILLION } from "./token-pricing";
export { TOKEN_RATE_USD_PER_MILLION } from "./token-pricing";

export type PlanCapabilities = {
  extensionAi: boolean
  primaryAnalysis: boolean
  seniorReview: boolean
  multiPairScanner: boolean
  customAlertRules: boolean
  priorityDeskSupport: boolean
}

export function getPlanCapabilities(planId: string): PlanCapabilities {
  const plan = planId.toLowerCase()
  const paid = ['pro', 'elite', 'ultra', 'premium', 'vip'].includes(plan)
  // Free includes API access with its own limits (1 key, $35 monthly credit, see free-plan.ts).
  const api = paid || plan === 'free'
  const senior = ['elite', 'ultra', 'premium', 'vip'].includes(plan)

  return {
    extensionAi: api,
    primaryAnalysis: api,
    seniorReview: senior,
    multiPairScanner: paid,
    customAlertRules: senior,
    priorityDeskSupport: ['ultra', 'premium', 'vip'].includes(plan),
  }
}

/** USD charged per 1,000,000 tokens of extension/API usage. */
// Rate is shared with the model catalogue through token-pricing.ts.

/** Daily token allowance per plan (prompt + completion tokens combined). */
export const PLAN_DAILY_TOKEN_LIMITS: Record<string, number> = {
  free: 1_000_000,
  pro: 4_000_000,
  elite: 10_000_000,
  ultra: 20_000_000,
  premium: 20_000_000,
  vip: 20_000_000,
}

/** API requests per minute per plan (each paid tier doubles the one below it from Pro). */
export const PLAN_API_RPM: Record<string, number> = {
  free: 10,
  pro: 20,
  elite: 40,
  ultra: 80,
  premium: 80,
  vip: 80,
}

export function getPlanApiRpm(planId: string): number {
  return PLAN_API_RPM[planId.toLowerCase()] ?? PLAN_API_RPM.free
}

/** Error for an API call over the plan's per-minute limit, or null when it may run. */
export function planRateBlock(input: { planId: string; requestsLastMinute: number }): string | null {
  const rpm = getPlanApiRpm(input.planId)
  if ((Number(input.requestsLastMinute) || 0) < rpm) return null
  const name = input.planId.charAt(0).toUpperCase() + input.planId.slice(1).toLowerCase()
  const more = input.planId.toLowerCase() === 'ultra' ? '' : ', or upgrade your plan for a higher limit'
  return `${name} plan limit: ${rpm} requests per minute. Wait a moment and try again${more}.`
}

/** Short label for the daily token allowance, e.g. "4M tokens a day". */
export function dailyTokenLabel(planId: string): string {
  const n = getPlanDailyTokenLimit(planId)
  return `${n >= 1_000_000 ? `${n / 1_000_000}M` : `${Math.round(n / 1000)}K`} tokens a day`
}

export function getPlanDailyTokenLimit(planId: string): number {
  return PLAN_DAILY_TOKEN_LIMITS[planId.toLowerCase()] ?? 0
}

/**
 * Effective daily quota is capped by the plan and by the current wallet.
 * Each complete $9.57 funds another 1M-token block. Below $9.57, the final block
 * scales proportionally so a falling balance immediately lowers the quota.
 */
export function getEffectiveDailyTokenLimit(planId: string, balanceUsd: number): number {
  const planLimit = getPlanDailyTokenLimit(planId)
  const safeBalance = Math.max(0, balanceUsd)
  const balanceLimit = safeBalance >= TOKEN_RATE_USD_PER_MILLION
    ? Math.floor(safeBalance / TOKEN_RATE_USD_PER_MILLION) * 1_000_000
    : Math.floor((safeBalance / TOKEN_RATE_USD_PER_MILLION) * 1_000_000)
  return Math.min(planLimit, balanceLimit)
}

/** Cost in USD for a given token count at the flat $9.57 / 1M token rate. */
export function tokensToUsd(tokens: number): number {
  return (Math.max(0, tokens) / 1_000_000) * TOKEN_RATE_USD_PER_MILLION
}

export function isGoldSymbol(symbol: string): boolean {
  const normalized = symbol.toUpperCase().replace(/[^A-Z]/g, '')
  return normalized === 'XAU' || normalized === 'GOLD' || normalized === 'XAUUSD'
}