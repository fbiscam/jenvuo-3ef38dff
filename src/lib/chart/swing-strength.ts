/**
 * Strong-swing filter: a fresh high/low counts for Sweep / Price Action tags
 * (and the entry plan) only when the leg from the previous opposite swing is
 * at least MIN_SWING_DEPTH_ATR × ATR(14) at the swing candle. Small choppy
 * swings inside consolidation are ignored. Closed candles only.
 */
type Bar = { t: number; o: number; h: number; l: number; c: number };
type Pivot = { t: number; price: number; kind: "high" | "low" };

export const MIN_SWING_DEPTH_ATR = 1.2;
export const CLEAN_30M_SWING_DEPTH_ATR = 2;

export function is30mSwingHistory(bars: Bar[]): boolean {
  const steps = new Map<number, number>();
  for (let i = 1; i < bars.length; i++) {
    const step = bars[i]!.t - bars[i - 1]!.t;
    if (step > 0) steps.set(step, (steps.get(step) ?? 0) + 1);
  }
  return [...steps].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] === 1_800_000;
}

/** First causal observation of a five-sided local turn and one-ATR closed retreat.
 * The original PA/Sweep must still confirm within its own one/two-bar window. */
export function cleanSwingObservedIndex(bars: Bar[], p: Pivot): number | null {
  const i = bars.findIndex(b => b.t === p.t);
  if (i < 5 || i + 5 >= bars.length) return null;
  const around = bars.slice(i - 5, i + 6);
  if (around.some((b, k) => k !== 5 && (p.kind === "high"
    ? b.h > p.price || (k > 5 && b.h === p.price)
    : b.l < p.price || (k > 5 && b.l === p.price)))) return null;
  const atr = atrAt(bars, i);
  if (atr <= 0) return null;
  if (bars.slice(i + 1, i + 6).some(b => p.kind === "high" ? b.h > p.price : b.l < p.price)) return null;
  for (let k = i + 1; k < bars.length; k++) {
    const b = bars[k]!;
    if (p.kind === "high" ? b.h > p.price : b.l < p.price) return null;
    if ((p.kind === "high" ? p.price - b.c : b.c - p.price) >= atr) return Math.max(i + 5, k);
  }
  return null;
}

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
