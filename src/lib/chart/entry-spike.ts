import type { ReactionBar } from "./ea-reaction";
import { STRICT_SWING_CONFIRMATION_SECONDS } from "./swing-strategy-policy";

export const ENTRY_SPIKE_ATR = 2.2;

/** Entry veto only. Never include the confirming candle in its own baseline. */
export function isConfirmationEntrySpike(closed: ReactionBar[], index: number): boolean {
  const bar = closed[index], previous = closed[index - 1];
  if (!bar || !previous || !STRICT_SWING_CONFIRMATION_SECONDS.has((bar.t - previous.t) / 1000) || index < 15) return false;
  let total = 0;
  for (let k = index - 14; k < index; k++) {
    const current = closed[k], prior = closed[k - 1];
    if (!current || !prior) return false;
    total += Math.max(current.h - current.l, Math.abs(current.h - prior.c), Math.abs(current.l - prior.c));
  }
  const atr = total / 14;
  return atr > 0 && bar.h - bar.l >= ENTRY_SPIKE_ATR * atr;
}