/**
 * Strong-swing filter: a fresh high/low counts for Sweep / Price Action tags
 * (and the entry plan) only when the leg from the previous opposite swing is
 * at least MIN_SWING_DEPTH_ATR × ATR(14) at the swing candle. Small choppy
 * swings inside consolidation are ignored. Closed candles only.
 */
type Bar = { t: number; o: number; h: number; l: number; c: number };
type Pivot = { t: number; price: number; kind: "high" | "low" };

export const MIN_SWING_DEPTH_ATR = 1.2;

function atrAt(bars: Bar[], i: number, period = 14): number {
  let sum = 0, n = 0;
  for (let k = Math.max(1, i - period + 1); k <= i; k++) {
    const b = bars[k], pc = bars[k - 1].c;
    sum += Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc));
    n++;
  }
  return n ? sum / n : 0;
}

/** Keys `${kind}:${t}` of pivots whose leg from the previous opposite pivot is big enough. */
export function strongSwingKeys(bars: Bar[], pivots: Pivot[], minAtr = MIN_SWING_DEPTH_ATR): Set<string> {
  const idx = new Map(bars.map((b, k) => [b.t, k] as const));
  const sorted = [...pivots].sort((a, b) => a.t - b.t);
  const out = new Set<string>();
  for (const p of sorted) {
    const i = idx.get(p.t);
    if (i == null || i < 1) continue;
    let opp: Pivot | undefined;
    for (const q of sorted) { if (q.t >= p.t) break; if (q.kind !== p.kind) opp = q; }
    if (!opp) continue;
    const depth = p.kind === "high" ? p.price - opp.price : opp.price - p.price;
    const atr = atrAt(bars, i);
    if (atr > 0 && depth >= atr * minAtr) out.add(`${p.kind}:${p.t}`);
  }
  return out;
}
