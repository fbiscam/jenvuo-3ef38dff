import type { SwingEntryTrade } from "./swing-entry-history";

export function swingRiskLabels(trade: SwingEntryTrade): Array<[string, number, string]> {
  if ((trade.lockedR ?? 0) > 0) return [[`${trade.side} ENTRY`, trade.entry, '#FD5510'], [`Trailing SL +${trade.lockedR}R`, trade.sl, '#16803c']];
  return trade.breakevenT !== undefined
    ? [["Breakeven", trade.entry, "#16803c"]]
    : [[`${trade.side} ENTRY`, trade.entry, "#FD5510"], ["SL", trade.sl, "rgb(239,68,68)"]];
}
const shown = (price: number) => price.toFixed(price < 10 ? 5 : 2);

/** Levels of a closed trade. An exit at the entry price shares one label, so two texts never print on the same line. */
export function closedTradeLabels(trade: SwingEntryTrade): Array<[string, number, string]> {
  const exit = trade.exit ?? trade.entry, initialSl = trade.initialSl ?? trade.sl, reason = trade.exitReason ?? "Exit";
  const rows: Array<[string, number, string]> = [];
  if (shown(exit) === shown(trade.entry)) rows.push([`Last ${trade.side} ENTRY · Closed · ${reason}`, trade.entry, "#FD5510"]);
  else rows.push([`Last ${trade.side} ENTRY`, trade.entry, "#FD5510"]);
  if (shown(exit) !== shown(initialSl)) rows.push(["Initial SL", initialSl, "rgb(239,68,68)"]);
  if (shown(exit) !== shown(trade.entry)) rows.push([`Closed · ${reason}`, exit, "#888888"]);
  return rows;
}

/** Text baselines for level labels: above its line by default, moved clear when another label already sits there. */
export function stackLabelBaselines(lineYs: number[], gap = 13): number[] {
  const placed: number[] = [];
  for (const y of lineYs) {
    const clear = (v: number) => placed.every((p) => Math.abs(p - v) >= gap);
    let baseline = y - 5;
    if (!clear(baseline)) { baseline = y + gap; while (!clear(baseline)) baseline += gap; }
    placed.push(baseline);
  }
  return placed;
}
