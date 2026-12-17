import type { StructurePivot } from "../analysis/market-structure-evidence";
import { swingLevelsVisible, type SwingEntryTrade, type SwingHistoryBar } from "./swing-entry-history";

/** Nearest untaken opposing liquidity known at entry, not a guaranteed fill or exit. */
export function estimatedSwingTarget(trade: SwingEntryTrade | null, pivots: StructurePivot[], closed: SwingHistoryBar[]): number | null {
  if (!trade || !swingLevelsVisible(trade)) return null;
  const kind = trade.side === "BUY" ? "high" : "low";
  const levels = pivots.filter(p => {
    const confirmed = closed[p.confirmedIndex];
    if (!confirmed || confirmed.t > trade.entryT || p.kind !== kind) return false;
    if (trade.side === "BUY" ? p.price <= trade.entry : p.price >= trade.entry) return false;
    return !closed.some(b => b.t > p.t && b.t <= trade.entryT && (kind === "high" ? b.h >= p.price : b.l <= p.price));
  }).map(p => p.price);
  if (!levels.length) return null;
  return trade.side === "BUY" ? Math.min(...levels) : Math.max(...levels);
}