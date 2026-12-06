/** Funded subscription tiers. Higher tiers retain Ultra's existing product limits. */
export const FUNDED_TIERS = [
  { id: "pro", name: "Pro", label: "$2.5K", maxBalance: 2500, price: 229, credit: 22.90, targetPct: 1 },
  { id: "elite", name: "Elite", label: "$10K", maxBalance: 10000, price: 449, credit: 44.90, targetPct: 1.5 },
  { id: "ultra", name: "Ultra", label: "$50K", maxBalance: 50000, price: 799, credit: 79.90, targetPct: 2 },
  { id: "premium", name: "Premium", label: "$100K", maxBalance: 100000, price: 1299, credit: 129.90, targetPct: 2 },
  { id: "vip", name: "VIP", label: "$400K", maxBalance: 400000, price: 2499, credit: 249.90, targetPct: 2 },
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
