/** Causal replay: a fresh extreme is known from its seven LEFT candles only.
 * It remains provisional until a later Candle-2 wick retest closes beyond the
 * reference. Never retrospectively enter on a pivot found using right bars. */
export type SwingHistoryBar = { t: number; o: number; h: number; l: number; c: number };
export type SwingEntryTrade = {
  t: number; entryT: number; side: "BUY" | "SELL"; entry: number; sl: number;
  exitT?: number; exit?: number; exitReason?: "SL" | "Opposite entry";
};
type Setup = { index: number; side: "BUY" | "SELL"; extreme: number; ref?: number };
export const SWING_HISTORY_DAYS = 30;
export const SWING_LEFT_BARS = 7;

export function replaySwingEntries(bars: SwingHistoryBar[], radius = SWING_LEFT_BARS): SwingEntryTrade[] {
  const trades: SwingEntryTrade[] = [];
  let buy: Setup | null = null;
  let sell: Setup | null = null;
  for (let k = radius; k < bars.length; k++) {
    const b = bars[k];
    if (!b) continue;
    const lastTrade = trades.at(-1);
    let active: SwingEntryTrade | null = lastTrade && lastTrade.exitT === undefined ? lastTrade : null;
    // Stops have priority over a close-price flip: OHLC cannot prove tick order.
    if (active && (active.side === "BUY" ? b.l <= active.sl : b.h >= active.sl)) {
      active.exitT = b.t;
      active.exit = active.side === "BUY" ? Math.min(b.o, active.sl) : Math.max(b.o, active.sl);
      active.exitReason = "SL";
      active = null;
    }
    if (buy && b.l < buy.extreme) buy = null;
    if (sell && b.h > sell.extreme) sell = null;
    const setups: Array<Setup | null> = [buy, sell];
    for (const setup of setups) {
      if (!setup) continue;
      if (k === setup.index + 1) {
        setup.ref = setup.side === "BUY" ? b.h : b.l;
        continue;
      }
      if (k <= setup.index + 1 || setup.ref === undefined) continue;
      const enters = setup.side === "BUY"
        ? b.l <= setup.ref && b.c > setup.ref
        : b.h >= setup.ref && b.c < setup.ref;
      if (!enters) continue;
      if (setup.side === "BUY") buy = null; else sell = null;
      if (active?.side === setup.side) continue;
      if (active) {
        active.exitT = b.t; active.exit = b.c; active.exitReason = "Opposite entry";
      }
      const pivot = bars[setup.index];
      if (!pivot) continue;
      active = { t: pivot.t, entryT: b.t, side: setup.side, entry: b.c, sl: setup.extreme };
      trades.push(active);
      // Both directions cannot close beyond opposite reference lines on one bar.
      break;
    }
    const left = bars.slice(k - radius, k);
    const freshLow = left.every(p => b.l < p.l);
    const freshHigh = left.every(p => b.h > p.h);
    // Outside bars are ambiguous: wait for an unambiguous extreme.
    if (freshLow && !freshHigh) buy = { index: k, side: "BUY", extreme: b.l };
    if (freshHigh && !freshLow) sell = { index: k, side: "SELL", extreme: b.h };
  }
  return trades;
}

export function lastThirtyDayTrades(trades: SwingEntryTrade[], endT: number): SwingEntryTrade[] {
  const start = endT - SWING_HISTORY_DAYS * 86_400_000;
  return trades.filter(t => (t.exitT ?? endT) >= start);
}
