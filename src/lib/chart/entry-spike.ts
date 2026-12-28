import type { ReactionBar } from "./ea-reaction";
import { STRICT_SWING_CONFIRMATION_SECONDS } from "./swing-strategy-policy";

export const ENTRY_SPIKE_ATR = 2.2;
export const ENTRY_LARGE_BODY_SHARE = 0.85;
export const ENTRY_LARGE_BODY_ATR = 1.8;

/** Wilder smoothing needs history; older weight beyond this is negligible. */
const ATR_LOOKBACK = 100;

/** Entry veto only. Wilder ATR(14) of the PRECEDING closed candles, as in the
 * owner-approved history check; never include the confirming candle itself. */
export function isConfirmationEntrySpike(closed: ReactionBar[], index: number): boolean {
  const bar = closed[index], previous = closed[index - 1];
  if (!bar || !previous || !STRICT_SWING_CONFIRMATION_SECONDS.has((bar.t - previous.t) / 1000) || index < 15) return false;
  const start = Math.max(1, index - ATR_LOOKBACK);
  let atr = 0;
  for (let k = start; k < index; k++) {
    const current = closed[k], prior = closed[k - 1];
    if (!current || !prior) return false;
    const range = Math.max(current.h - current.l, Math.abs(current.h - prior.c), Math.abs(current.l - prior.c));
    atr = k < start + 14 ? atr + range / 14 : (atr * 13 + range) / 14;
  }
  const range = bar.h - bar.l;
  const body = Math.abs(bar.c - bar.o);
  return atr > 0 && range > 0 && (
    range >= ENTRY_SPIKE_ATR * atr ||
    (range >= ENTRY_LARGE_BODY_ATR * atr && body + range * 1e-12 >= ENTRY_LARGE_BODY_SHARE * range)
  );
}
