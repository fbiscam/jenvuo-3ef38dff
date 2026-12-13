import type { SwingEntryTrade } from "./chart/swing-entry-history";

export const ENTRY_STEP_MS = 15 * 60_000;

/** Only newly closed entries since opt-in; never mail a backtest on activation. */
export function entryEmailEligible(trade: SwingEntryTrade, enabled: boolean, enabledAt: string | null, now: number): boolean {
  const closedAt = trade.entryT + ENTRY_STEP_MS;
  const since = enabledAt ? Date.parse(enabledAt) : NaN;
  return enabled && Number.isFinite(since) && closedAt >= since && closedAt <= now && now - closedAt < 2 * ENTRY_STEP_MS;
}

export function combinedEntryEmail(trade: SwingEntryTrade, previous?: SwingEntryTrade) {
  const fmt = (price: number) => price.toFixed(2);
  const previousExit = previous?.exit !== undefined && previous.exitT !== undefined ? {
    side: previous.side, entry: fmt(previous.entry), exit: fmt(previous.exit),
    reason: previous.exitReason ?? "Opposite entry",
    time: new Date(previous.exitT + (previous.exitReason === "Opposite entry" ? ENTRY_STEP_MS : 0)).toISOString(),
    points: ((previous.exit - previous.entry) * (previous.side === "BUY" ? 1 : -1)).toFixed(2),
  } : null;
  return {
    side: trade.side, entry: fmt(trade.entry), sl: fmt(trade.sl),
    confirmedAt: new Date(trade.entryT + ENTRY_STEP_MS).toISOString(),
    tp: "Entry-to-entry: exit at the next opposite confirmed entry, unless SL is hit first. No fixed TP price.",
    previous: previousExit,
  };
}