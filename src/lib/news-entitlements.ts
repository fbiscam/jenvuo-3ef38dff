import type { NewsPair } from "./pair-news";
/** Paid news markets; legacy higher subscriptions keep the full set until expiry. */
export function newsPairsForPlan(plan: string | null | undefined, active: boolean, admin = false): NewsPair[] {
  if (admin) return ["XAUUSD", "BTCUSD", "EURUSD"];
  if (!active) return [];
  if (plan === "pro") return ["XAUUSD"];
  if (plan === "elite") return ["XAUUSD", "BTCUSD"];
  if (["ultra", "premium", "vip"].includes(plan ?? "")) return ["XAUUSD", "BTCUSD", "EURUSD"];
  return [];
}
