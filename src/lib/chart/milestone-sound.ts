import type { SwingEntryTrade } from "./swing-entry-history";
/** Sound only an active Entry or +1R state; first load is silent at the caller. */
export function milestoneSoundKey(trade: SwingEntryTrade | null | undefined): string | null {
  if (!trade || trade.exitT !== undefined) return null;
  return `${trade.entryT}:${trade.breakevenT === undefined ? "entry" : "breakeven"}`;
}
