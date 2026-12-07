/**
 * 15M Swing Break strategy (XAU/USD, BTC/USD, EUR/USD). Closed candles only.
 * After a swing low (Low/HL/LL), the first later candle whose BODY closes above
 * the swing candle's high = BUY; after a swing high, a body close below the
 * swing candle's low = SELL. No sweep or price-action filter (user rule).
 * Entry = that close, SL = swing wick ± 0.05 ATR(14), TP1 = 2R, TP2 = 3R.
 * A setup dies if price takes the swing wick before the break, or if no break
 * prints within MAX_BREAK_BARS; an open plan is dropped once a closed candle's
 * wick hits SL or TP2.
 */
type Bar = { t: number; o: number; h: number; l: number; c: number };

export type SwingBreakPlan = {
  t: number;
  entryT: number;
  side: "BUY" | "SELL";
  entry: number;
  sl: number;
  tp1: number;
  tp2: number;
};

export const SWING_BREAK_SL_ATR = 0.05;
export const SWING_BREAK_TP1_R = 2;
export const SWING_BREAK_TP2_R = 3;
export const MAX_BREAK_BARS = 10;

function atr(bars: Bar[], i: number, period = 14): number {
  let sum = 0;
  let n = 0;
  for (let k = Math.max(1, i - period + 1); k <= i; k++) {
    const b = bars[k];
    const pc = bars[k - 1].c;
    sum += Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc));
    n++;
  }
  return n ? sum / n : 0;
}

/** Trade plan for one swing, or null when no valid break printed. */
export function swingBreakFor(closed: Bar[], index: number, kind: "high" | "low"): SwingBreakPlan | null {
  if (index < 1 || index >= closed.length) return null;
  const sw = closed[index];
  const high = kind === "high";
  for (let k = index + 1; k < closed.length && k <= index + MAX_BREAK_BARS; k++) {
    const b = closed[k];
    // Wick took the swing extreme first: the swing failed.
    if (high ? b.h > sw.h : b.l < sw.l) return null;
    // Body close beyond the swing candle's opposite end confirms the swing.
    if (!(high ? b.c < sw.l : b.c > sw.h)) continue;
    const buf = atr(closed, index) * SWING_BREAK_SL_ATR;
    const entry = b.c;
    const sl = high ? sw.h + buf : sw.l - buf;
    const risk = high ? sl - entry : entry - sl;
    if (!(risk > 0)) return null;
    return {
      t: sw.t,
      entryT: b.t,
      side: high ? "SELL" : "BUY",
      entry,
      sl,
      tp1: high ? entry - risk * SWING_BREAK_TP1_R : entry + risk * SWING_BREAK_TP1_R,
      tp2: high ? entry - risk * SWING_BREAK_TP2_R : entry + risk * SWING_BREAK_TP2_R,
    };
  }
  return null;
}

/** Newest still-open Swing Break plan across the given swings. */
export function computeSwingBreakPlan(
  closed: Bar[],
  swings: Array<{ index: number; kind: "high" | "low" }>,
): SwingBreakPlan | null {
  const plans = swings
    .map((s) => swingBreakFor(closed, s.index, s.kind))
    .filter((p): p is SwingBreakPlan => !!p)
    .sort((a, b) => b.entryT - a.entryT);
  const p = plans[0];
  if (!p) return null;
  const start = closed.findIndex((b) => b.t === p.entryT);
  for (let k = start + 1; k > 0 && k < closed.length; k++) {
    const b = closed[k];
    const buy = p.side === "BUY";
    if (buy ? b.l <= p.sl || b.h >= p.tp2 : b.h >= p.sl || b.l <= p.tp2) return null;
  }
  return p;
}
