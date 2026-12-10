import type { OhlcvBar } from "./indicators";

/** Revisions smaller than this share of price never repaint a closed candle. */
export const CLOSED_BAR_TOLERANCE = 0.0002;

/**
 * Once a candle has been seen closed, tiny provider revisions (a few cents on
 * Gold, ~2 pips on EUR/USD) keep the shown OHLC so its colour cannot flip on a
 * later refresh. Large genuine corrections and replaced placeholder candles
 * (volume 0) still come through.
 */
export function lockClosedBars(previous: OhlcvBar[], incoming: OhlcvBar[], step: number, now: number): OhlcvBar[] {
  if (!previous.length || !incoming.length) return incoming;
  const lastSeen = previous.at(-1);
  const old = new Map(previous.map((b) => [b.time, b]));
  return incoming.map((b) => {
    const p = old.get(b.time);
    if (!p || p === lastSeen || p.volume === 0) return b;
    if ((b.time + step) * 1000 > now) return b;
    const tol = Math.abs(p.close) * CLOSED_BAR_TOLERANCE;
    const small = Math.abs(p.open - b.open) <= tol && Math.abs(p.high - b.high) <= tol
      && Math.abs(p.low - b.low) <= tol && Math.abs(p.close - b.close) <= tol;
    return small ? { ...b, open: p.open, high: p.high, low: p.low, close: p.close } : b;
  });
}
