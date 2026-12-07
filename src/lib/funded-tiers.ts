/** Funded subscription tiers. Higher tiers retain Ultra's existing product limits. */
export const FUNDED_TIERS = [
  { id: "pro", name: "Pro", label: "$10K", range: "$2.5K–$10K", maxBalance: 10000, price: 29, credit: 5.80, targetPct: 1 },
  { id: "elite", name: "Elite", label: "$25K", range: "Over $10K–$25K", maxBalance: 25000, price: 49, credit: 9.80, targetPct: 1.5 },
  { id: "ultra", name: "Ultra", label: "$50K", range: "Over $25K–$50K", maxBalance: 50000, price: 79, credit: 15.80, targetPct: 2 },
  { id: "premium", name: "Premium", label: "$100K", range: "Over $50K–$100K", maxBalance: 100000, price: 1299, credit: 324.75, targetPct: 2 },
  { id: "vip", name: "VIP", label: "$400K", range: "Over $100K–$400K", maxBalance: 400000, price: 2499, credit: 624.75, targetPct: 2 },
] as const;
export type FundedTierId = (typeof FUNDED_TIERS)[number]["id"];
export function fundedTier(id: string | null | undefined) { return FUNDED_TIERS.find(t => t.id === id); }
/** Capacity applies to each licensed MT5 account, not a promised funded account grant. */
export function fundedBalanceBlock(id: string, balance: number): string | null {
  const tier = fundedTier(id);
  if (!tier) return null;
  if (!Number.isFinite(balance) || balance <= 0) return "balance_unavailable";
  return balance > tier.maxBalance ? "account_capacity" : null;
}

/** Compatible EAs know three paid wire names; real billing tier stays server-side. */
export function botWirePlan(id: string): string { return id === "premium" || id === "vip" ? "ultra" : id; }

export const FUNDED_PRICES = Object.fromEntries(FUNDED_TIERS.map(t => [t.id, t.price])) as Record<FundedTierId, number>;
export const FUNDED_CREDITS = Object.fromEntries(FUNDED_TIERS.map(t => [t.id, t.credit])) as Record<FundedTierId, number>;
export const FUNDED_TARGETS = Object.fromEntries(FUNDED_TIERS.map(t => [t.id, t.targetPct])) as Record<FundedTierId, number>;

/** Shared account-size choices and inclusive upper boundaries for pricing selection. */
export const FUNDED_ACCOUNT_SIZES = [2500, 5000, 10000, 25000, 50000, 100000, 200000, 400000] as const;
export function fundedTierForBalance(balance: number) {
  if (!Number.isFinite(balance) || balance < 2500) return undefined;
  return FUNDED_TIERS.find(t => balance <= t.maxBalance);
}

/** Legacy tiers remain readable for existing subscriptions, never offered for new purchases. */
export const TERMINAL_PLANS = FUNDED_TIERS.filter(t => t.id === "pro" || t.id === "elite" || t.id === "ultra");
