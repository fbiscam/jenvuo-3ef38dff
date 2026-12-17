/** Closed-candle port of v8.02 SweepVerdict / PriceActionVerdict.
 * First qualifying reaction wins; Candle 2 only retries a no-confluence Candle 1.
 * Display evidence, not execution or a guarantee of broker-feed parity. */
export type ReactionBar = { t: number; o: number; h: number; l: number; c: number };
export type EaReaction = {
  pa: "pin" | "engulfing" | "displacement" | "none";
  sweep: 0 | 1 | 2;
  level: number | null;
  buyers: number;
  reaction: 0 | 1 | 2;
  expired: boolean;
};
export const EA_REACTION_BARS = 2;
// Strict chart evidence only; legacy EA parity remains unchanged.
export const STRICT_REVERSAL_CONTROL = 60;
export const STRICT_REACTION_ATR = 0.35;

function atrAt(bars: ReactionBar[], i: number): number {
  let sum = 0, n = 0;
  for (let k = Math.max(1, i - 13); k <= i; k++) {
    const b = bars[k], previous = bars[k - 1];
    if (!b || !previous) continue;
    sum += Math.max(b.h - b.l, Math.abs(b.h - previous.c), Math.abs(b.l - previous.c));
    n++;
  }
  return n ? sum / n : 0;
}

export function evaluateEaReaction(bars: ReactionBar[], i: number, kind: "high" | "low", strict30m = false, displayedSwing = false): EaReaction {
  const empty: EaReaction = { pa: "none", sweep: 0, level: null, buyers: 50, reaction: 0, expired: false };
  const s = bars[i], first = bars[i + 1], high = kind === "high";
  if (!s || i < (strict30m ? 10 : 7) || !first) return empty;
  // The EA observes the swing on Candle 1, not retrospectively on Candle 2.
  // Display selection already establishes the local leg. A lower high can have
  // strong PA without beating the prior leg's high; actual sweep still must.
  const isHigh = first.h < s.h && first.c < s.c && (displayedSwing || bars.slice(i - (strict30m ? 10 : 7), i).every(b => b.h <= s.h));
  const isLow = first.l > s.l && first.c > s.c && (displayedSwing || bars.slice(i - (strict30m ? 10 : 7), i).every(b => b.l >= s.l));
  if (isHigh === isLow || (high ? !isHigh : !isLow)) return { ...empty, expired: true };
  const atr = atrAt(bars, i), body = Math.abs(s.c - s.o), range = s.h - s.l;
  const wick = high ? s.h - Math.max(s.o, s.c) : Math.min(s.o, s.c) - s.l;
  const lookback = bars.slice(i - 10, i);
  const level = i >= 10 ? (high ? Math.max(...lookback.map(b => b.h)) : Math.min(...lookback.map(b => b.l))) : null;
  const avg = lookback.reduce((sum, b) => sum + b.h - b.l, 0) / lookback.length;
  for (let r = 1; r <= EA_REACTION_BARS; r++) {
    const current = bars[i + r], previous = bars[i + r - 1];
    if (!current || !previous) return { ...empty, level };
    const reactions = bars.slice(i + 1, i + r + 1);
    if (reactions.some(b => high ? b.h >= s.h : b.l <= s.l)) return { ...empty, level, expired: true };
    let buy = 0, total = 0;
    for (const b of [s, ...reactions]) { const range = b.h - b.l; if (range > 0) { buy += b.c - b.l; total += range; } }
    const buyers = total > 0 ? buy / total * 100 : 50;
    let pa: EaReaction["pa"] = "none";
    if (i >= 16 && (high ? buyers <= 45 : buyers >= 55) && (high ? current.c < s.c : current.c > s.c)) {
      if (r === 1 && range > 0 && wick >= 2 * body && wick >= 0.5 * range) pa = "pin";
      else {
        const engulf = high
          ? current.c < current.o && current.c < Math.min(previous.o, previous.c) && current.o >= Math.max(previous.o, previous.c) - 0.1 * atr
          : current.c > current.o && current.c > Math.max(previous.o, previous.c) && current.o <= Math.min(previous.o, previous.c) + 0.1 * atr;
        if (engulf && Math.abs(current.c - current.o) >= Math.abs(previous.c - previous.o)) pa = "engulfing";
        else if (high ? current.c < s.l - 0.3 * atr : current.c > s.h + 0.3 * atr) pa = "displacement";
      }
    }
    let sweep: EaReaction["sweep"] = 0;
    if (level !== null && (high ? s.h > level : s.l < level) && (high ? s.h - level : level - s.l) >= avg * 0.1 &&
        reactions.every(b => high ? b.c < level : b.c > level)) {
      const clear = high ? Math.min(s.o, s.c) - current.c : current.c - Math.max(s.o, s.c);
      if (clear >= avg * 0.1 && Math.abs(current.c - current.o) >= avg * 0.3) {
        const inside = high ? s.c < level : s.c > level;
        sweep = inside && wick >= Math.max(body, avg * 0.05) * 1.5 ? 2 : 1;
      }
    }
    if (strict30m) {
      // Require stronger OHLC control, directional body and displacement on strict chart intervals.
      const directional = high ? current.c < current.o : current.c > current.o;
      const clear = high ? Math.min(s.o, s.c) - current.c : current.c - Math.max(s.o, s.c);
      const controlOk = (high ? 100 - buyers : buyers) >= STRICT_REVERSAL_CONTROL;
      if (!controlOk || !directional || Math.abs(current.c - current.o) < STRICT_REACTION_ATR * atr || clear < STRICT_REACTION_ATR * atr) pa = "none";
      // Only a strong same-candle rejection and held reclaim may print.
      if (sweep !== 2 || !controlOk || !directional || Math.abs(current.c - current.o) < STRICT_REACTION_ATR * atr || clear < STRICT_REACTION_ATR * atr) sweep = 0;
      if (level !== null && (high ? s.h > level : s.l < level) &&
          reactions.some(b => high ? b.c >= level : b.c <= level)) sweep = 0;
    }
    if (pa !== "none" || sweep > 0) return { pa, sweep, level, buyers, reaction: r === 1 ? 1 : 2, expired: true };
    if (r === 2) return { ...empty, level, buyers, expired: true };
  }
  return empty;
}
