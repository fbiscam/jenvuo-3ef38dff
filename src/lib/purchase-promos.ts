import { isPurchasablePlanId, PLAN_API_CREDIT, planPrice } from "./plan-pricing";
import type { Quote } from "./payments/shared";

export const PURCHASE_OFFERS = [
  { code: "FIRST30", label: "First purchase", kind: "Regular offer", percent: 30, firstPurchaseOnly: true, startsAt: "2026-12-06T06:56:00Z", endsAt: null },
  { code: "CYBERMONDAY20", label: "Cyber Monday", kind: "Event offer", percent: 20, firstPurchaseOnly: false, startsAt: "2026-12-06T06:56:00Z", endsAt: "2026-12-13T06:56:00Z" },
] as const;

export function isPurchasePromo(code: string | null | undefined): boolean {
  return PURCHASE_OFFERS.some(offer => offer.code === code?.trim().toUpperCase());
}

export type PurchasePromo = { code: string; discount_pct: number; first_purchase_only: boolean; starts_at: string; ends_at: string | null; active: boolean };

/** Uses the canonical retail price, never a browser-supplied amount. Discounts do not reduce plan credit. */
export function purchasePromoQuote(args: { planId: string; code?: string | null; promo: PurchasePromo | null; hasPaidPurchase: boolean; alreadyClaimed: boolean; now?: number }): Quote {
  const price = isPurchasablePlanId(args.planId) ? planPrice(args.planId) : 0;
  const quote: Quote = { amountUsd: price, payUsd: price, creditUsd: isPurchasablePlanId(args.planId) ? PLAN_API_CREDIT[args.planId] : 0, bonusUsd: 0, promoCode: null, promoType: null, promoNote: null, error: null };
  if (!isPurchasablePlanId(args.planId)) return { ...quote, error: "Pick a plan to continue." };
  const code = args.code?.trim().toUpperCase() ?? "";
  if (!code) return quote;
  const p = args.promo;
  const now = args.now ?? Date.now();
  if (!isPurchasePromo(code) || !p || p.code !== code || !p.active || !Number.isFinite(p.discount_pct) || p.discount_pct <= 0 || p.discount_pct >= 100) return { ...quote, error: "Invalid purchase offer." };
  if (now < Date.parse(p.starts_at) || (p.ends_at && now >= Date.parse(p.ends_at))) return { ...quote, error: "This purchase offer is not active." };
  if (args.alreadyClaimed) return { ...quote, error: "You have already used this purchase offer." };
  if (p.first_purchase_only && args.hasPaidPurchase) return { ...quote, error: "This offer is for your first paid plan purchase only." };
  const discount = Math.round(price * p.discount_pct) / 100;
  return { ...quote, payUsd: Math.round((price - discount) * 100) / 100, bonusUsd: discount, promoCode: code, promoType: "discount", promoNote: `${p.discount_pct}% off · one offer per purchase` };
}