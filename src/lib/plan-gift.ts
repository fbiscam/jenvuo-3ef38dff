import { FUNDED_TIERS, type FundedTierId } from "./funded-tiers";
import { PLAN_API_KEYS, TERMINAL_DAILY_HOURS } from "./free-plan";
import { licenseLimit } from "./mt5-licenses";
import { getPlanApiRpm, PLAN_DAILY_TOKEN_LIMITS } from "./plan-entitlements";
/**
 * Plan promo codes ("plan gifts"): the Ops console gives one email address
 * Any paid funded tier for a fixed number of months. Redemption itself runs in
 * the database (`redeem_plan_gift`), locked to the recipient email.
 */
export type GiftPlanId = FundedTierId;

export const GIFT_PLANS: GiftPlanId[] = ["pro", "elite", "ultra", "premium", "vip"];
export const GIFT_MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type GiftMonths = (typeof GIFT_MONTHS)[number];

export const GIFT_PLAN_PERKS = Object.fromEntries(FUNDED_TIERS.map(t => [t.id, {
  name: t.name, perks: [`$${t.price.toLocaleString("en-US")}/month retail value`, `$${t.credit.toFixed(2)} API credit every month`, `JX Bot with a ${t.targetPct}% daily cap on ${licenseLimit(t.id)} IPs`, `${TERMINAL_DAILY_HOURS[t.id]} hours of Terminal strategies a day`, `${PLAN_API_KEYS[t.id]} API keys, ${getPlanApiRpm(t.id)} requests per minute`, `${PLAN_DAILY_TOKEN_LIMITS[t.id] / 1_000_000}M tokens per day`],
}])) as Record<GiftPlanId, { name: string; perks: string[] }>;

export function isGiftPlan(v: unknown): v is GiftPlanId {
  return typeof v === "string" && (GIFT_PLANS as string[]).includes(v);
}

export function isGiftMonths(v: unknown): v is GiftMonths {
  return typeof v === "number" && (GIFT_MONTHS as readonly number[]).includes(v);
}

export function monthsLabel(m: number): string {
  return m === 1 ? "1 month" : `${m} months`;
}

// No 0/O/1/I so codes are easy to read and type from an email.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** e.g. JNV-ELITE-5M-7K3Q-X9PD */
export function makeGiftCode(plan: GiftPlanId, months: GiftMonths, random: (n: number) => Uint8Array): string {
  const bytes = random(8);
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[(bytes[i] ?? 0) % ALPHABET.length];
  return `JNV-${plan.toUpperCase()}-${months}M-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Codes are stored upper-case; matching ignores case and spaces. */
export function normalizeGiftCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/** Plan gift codes look like JNV-<PLAN>-<N>M-XXXX-XXXX. */
export function looksLikeGiftCode(code: string): boolean {
  return /^JNV-(PRO|ELITE|ULTRA|PREMIUM|VIP)-([1-9]|1[0-2])M-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalizeGiftCode(code));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function validGiftEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim()) && email.trim().length <= 254;
}
