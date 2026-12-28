import type { SwingEntryTrade } from "./swing-entry-history";

export function swingRiskLabels(trade: SwingEntryTrade): Array<[string, number, string]> {
  if ((trade.lockedR ?? 0) > 0) return [[`${trade.side} ENTRY`, trade.entry, '#FD5510'], [`Trailing SL +${trade.lockedR}R`, trade.sl, '#16803c']];
  return trade.breakevenT !== undefined
    ? [["Breakeven", trade.entry, "#16803c"]]
    : [[`${trade.side} ENTRY`, trade.entry, "#FD5510"], ["SL", trade.sl, "rgb(239,68,68)"]];
}