/**
 * 15M Swing Break strategy (XAU/USD, BTC/USD, EUR/USD). Closed candles only.
 * After a swing low (Low/HL/LL), the first later candle whose BODY closes above
 * swing candle's body top = BUY; after a swing high, a body close below the
 * swing candle's body bottom = SELL. No sweep or price-action filter (user rule).
 * Entry = that close, SL = swing wick ± 0.05 ATR(14), TP2 = 3R.
 * With `shield` (Terminal 15M): the swing must sweep the prior 10 candles' extreme,
 * the confirming candle must be bigger than the swing candle; pressure is display-only.
 * The plan hides once a fresh swing forms after entry.
 * TP1 starts at 2R, then follows the newest post-entry opposing swing wick,
 * including live, unconfirmed swings on the profitable side of entry.
 * A setup dies if price takes the swing wick before the break, or if no break
 * prints within MAX_BREAK_BARS; an open plan is dropped once a closed candle's
 * wick hits SL or the projected TP1. TP2 is compatibility data only, never displayed or used as an exit.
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
/** Fakeout shield: candles before the swing whose extreme the swing wick must sweep. */
export const SHIELD_SWEEP_LOOKBACK = 10;
/** Fakeout shield: trade-side pressure on the confirming candle must exceed this share. */
export const SHIELD_PRESSURE = 0.5;

export type SwingBreakOptions = { shield?: boolean };

/** Buyer share of one candle: where it closed inside its range (0..1). */
export function candleBuyShare(b: Bar): number {
  const r = b.h - b.l;
  return r > 0 ? (b.c - b.l) / r : 0.5;
}

/** Swing wick took the prior candles' extreme and closed back inside. */
export function swingSwept(closed: Bar[], index: number, kind: "high" | "low"): boolean {
  const sw = closed[index];
  const from = Math.max(0, index - SHIELD_SWEEP_LOOKBACK);
  if (!sw || index - from < 1) return false;
  const prior = closed.slice(from, index);
  if (kind === "high") {
    const lvl = Math.max(...prior.map((b) => b.h));
    return sw.h > lvl && sw.c < lvl;
  }
  const lvl = Math.min(...prior.map((b) => b.l));
  return sw.l < lvl && sw.c > lvl;
}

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

/**
 * Terminal 15M retest strategy (XAU/USD, EUR/USD). Candle 2 (right after the
 * swing candle) must be bigger than the swing candle; its far wick (low for
 * SELL, high for BUY) is the reference line. No entry on that breakout candle.
 * Price must first close a body beyond the line, then a later candle of any
 * colour touches or crosses the line with its wick and closes back on the
 * trade side: entry at that close. SL = most extreme wick of candles after the
 * swing candle up to the retest ± 0.05 ATR. No candle limit; a wick through the
 * swing extreme before entry cancels the setup.
 */
export function swingRetestFor(closed: Bar[], index: number, kind: "high" | "low"): SwingBreakPlan | null {
  const sw = closed[index];
  const c2 = closed[index + 1];
  if (!sw || !c2 || index < 1) return null;
  const high = kind === "high";
  if (high ? c2.h > sw.h : c2.l < sw.l) return null;
  if (!(c2.h - c2.l > sw.h - sw.l)) return null;
  const ref = high ? c2.l : c2.h;
  let broke = false;
  let ext = high ? c2.h : c2.l;
  for (let k = index + 2; k < closed.length; k++) {
    const b = closed[k];
    if (high ? b.h > sw.h : b.l < sw.l) return null;
    ext = high ? Math.max(ext, b.h) : Math.min(ext, b.l);
    if (!broke) {
      if (high ? b.c < ref : b.c > ref) broke = true;
      continue;
    }
    const touched = high ? b.h >= ref : b.l <= ref;
    const rejected = high ? b.c < ref : b.c > ref;
    if (!touched || !rejected) continue;
    const buf = atr(closed, index) * SWING_BREAK_SL_ATR;
    const entry = b.c;
    const sl = high ? ext + buf : ext - buf;
    const risk = high ? sl - entry : entry - sl;
    if (!(risk > 0)) return null;
    return {
      t: sw.t, entryT: b.t, side: high ? "SELL" : "BUY", entry, sl,
      tp1: high ? entry - risk * SWING_BREAK_TP1_R : entry + risk * SWING_BREAK_TP1_R,
      tp2: high ? entry - risk * SWING_BREAK_TP2_R : entry + risk * SWING_BREAK_TP2_R,
    };
  }
  return null;
}

/** Trade plan for one swing, or null when no valid break printed. */
export function swingBreakFor(closed: Bar[], index: number, kind: "high" | "low", opts: SwingBreakOptions = {}): SwingBreakPlan | null {
  if (index < 1 || index >= closed.length) return null;
  const sw = closed[index];
  const high = kind === "high";
  if (opts.shield) return swingRetestFor(closed, index, kind);
  for (let k = index + 1; k < closed.length && k <= index + MAX_BREAK_BARS; k++) {
    const b = closed[k];
    // Wick took the swing extreme first: the swing failed.
    if (high ? b.h > sw.h : b.l < sw.l) return null;
    // Break the body, not the distant opposite wick: do not delay the entry.
    if (!(high ? b.c < Math.min(sw.o, sw.c) : b.c > Math.max(sw.o, sw.c))) continue;
    if (opts.shield) {
      // Larger closed reaction confirms displacement; pressure never gates this strategy.
      if (!(b.h - b.l > sw.h - sw.l)) continue;
    }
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
  targets: Array<{ t: number; price: number; kind: "high" | "low" }> = swings.flatMap((s) => {
    const b = closed[s.index];
    return b ? [{ t: b.t, price: s.kind === "high" ? b.h : b.l, kind: s.kind }] : [];
  }),
  opts: SwingBreakOptions = {},
): SwingBreakPlan | null {
  const plans = swings
    .map((s) => swingBreakFor(closed, s.index, s.kind, opts))
    .filter((p): p is SwingBreakPlan => !!p)
    .sort((a, b) => b.entryT - a.entryT);
  const newest = plans[0];
  if (!newest) return null;
  // Previous opposing wick is the observable destination for the next swing.
  // If it is not on the profit side, retain a labelled estimate of 2R.
  const prior = swings.filter(s => {
    const b = closed[s.index];
    return b && b.t < newest.t && (newest.side === "BUY" ? s.kind === "high" && b.h > newest.entry : s.kind === "low" && b.l < newest.entry);
  }).sort((a, b) => b.index - a.index)[0];
  const priorBar = prior ? closed[prior.index] : undefined;
  const p = priorBar ? { ...newest, tp1: newest.side === "BUY" ? priorBar.h : priorBar.l } : newest;
  const start = closed.findIndex((b) => b.t === p.entryT);
  for (let k = start + 1; k > 0 && k < closed.length; k++) {
    const b = closed[k];
    const buy = p.side === "BUY";
    if (buy ? b.l <= p.sl || b.h >= p.tp1 : b.h >= p.sl || b.l <= p.tp1) return null;
  }
  // Auto-hide: once a fresh swing forms after the entry candle, wait for the next setup.
  if (opts.shield && (swings.some((s) => s.index > start && start >= 0) || targets.some((s) => s.t > p.entryT))) return null;
  const target = targets
    .filter((s) => s.t > p.entryT && (p.side === "BUY"
      ? s.kind === "high" && s.price > p.entry
      : s.kind === "low" && s.price < p.entry))
    .sort((a, b) => b.t - a.t)[0];
  return target ? { ...p, tp1: target.price } : p;
}
