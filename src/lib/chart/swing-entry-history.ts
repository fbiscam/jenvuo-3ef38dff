import { FRACTAL_RADIUS, visibleLiveSwings } from "./live-swings";
import { entryPause } from './entry-pause';
/** Causal replay: a fresh extreme is known from its FRACTAL_RADIUS LEFT candles only.
 * It remains provisional until a later Candle-2 wick retest closes beyond the
 * reference. Never retrospectively enter on a pivot found using right bars. */
export type SwingHistoryBar = { t: number; o: number; h: number; l: number; c: number };
export type SwingEntryTrade = {
  t: number; entryT: number; side: "BUY" | "SELL"; entry: number; sl: number; initialSl?: number; breakevenT?: number; partialClosePercent?: number; remainingPercent?: number;
  lockedR?: number;
  /** Candle on which the current protective stop was promoted. */
  stopArmedT?: number;
  /** First observed integer RR touches, before exit; email metadata only. */
  rrMilestones?: Array<{ r: number; t: number; live: boolean }>;
  /** Last live observation, to exclude extrema printed before a stop was armed. */
  liveRiskBar?: { t: number; h: number; l: number };
  exitT?: number; exitOnForming?: boolean; exit?: number; exitReason?: "SL" | "Breakeven" | "Trailing stop" | "Opposite entry" | "Fresh swing";
  /** Exit-only provisional one-candle turn; never new entry evidence. */
  exitTurn?: { t: number; price: number; kind: "high" | "low" };
  /** Display only: exact label of the opposite swing that ended the trade. */
  exitSwing?: "HH" | "LH" | "LL" | "HL";
};
type Setup = { index: number; side: "BUY" | "SELL"; extreme: number; pullbackWick?: number; ref?: number; refRange?: number };
export const SWING_HISTORY_DAYS = 30;
export const SWING_LEFT_BARS = FRACTAL_RADIUS;

/** Only the current, unexited entry owns visible risk levels. */
export function swingLevelsVisible(trade: SwingEntryTrade): boolean {
  return trade.exitT === undefined;
}

export function replaySwingEntries(bars: SwingHistoryBar[], radius = SWING_LEFT_BARS, forming: SwingHistoryBar | null = null, strict30m = false, signalAsset?: string): SwingEntryTrade[] {
  const trades: SwingEntryTrade[] = [];
  let buy: Setup | null = null;
  let sell: Setup | null = null;
  // Bar index of the open trade's entry candle: an exit swing must print later.
  let entryIndex = -1;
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
      // Candle 1 is excluded. Track every closed pullback wick through entry,
      // including smaller crossings that leave the setup waiting.
      if (k > setup.index) {
        const wick = setup.side === "BUY" ? b.l : b.h;
        setup.pullbackWick = setup.pullbackWick === undefined ? wick
          : setup.side === "BUY" ? Math.min(setup.pullbackWick, wick) : Math.max(setup.pullbackWick, wick);
      }
      if (k === setup.index + 1) {
        setup.ref = setup.side === "BUY" ? b.h : b.l;
        setup.refRange = b.h - b.l;
        continue;
      }
      if (k <= setup.index + 1 || setup.ref === undefined || setup.refRange === undefined) continue;
      const pivot = bars[setup.index];
      if (!pivot) continue;
      // Full wick-to-wick range, strictly larger than BOTH reference candles.
      // Smaller/equal crossings leave the setup waiting, with no expiry count.
      const range = b.h - b.l;
      if (range <= pivot.h - pivot.l || range <= setup.refRange) continue;
      const enters = setup.side === "BUY"
        ? b.l <= setup.ref && b.c > setup.ref
        : b.h >= setup.ref && b.c < setup.ref;
      if (!enters) continue;
      if (signalAsset && entryPause(bars.slice(0, k + 1), [], signalAsset)) {
        if (setup.side === 'BUY') buy = null; else sell = null;
        continue;
      }
      if (setup.side === "BUY") buy = null; else sell = null;
      if (active?.side === setup.side) continue;
      if (active) {
        active.exitT = b.t; active.exit = b.c; active.exitReason = "Opposite entry";
      }
      // Freeze the full post-pivot pullback wick at confirmation, never C1.
      active = { t: pivot.t, entryT: b.t, side: setup.side, entry: b.c,
        sl: setup.pullbackWick ?? (setup.side === "BUY" ? b.l : b.h) };
      trades.push(active);
      entryIndex = k;
      // The opposite setup must belong to the next leg, never a stale pivot
      // preceding the swing that just entered.
      if (buy && buy.index <= setup.index) buy = null;
      if (sell && sell.index <= setup.index) sell = null;
      // Both directions cannot close beyond opposite reference lines on one bar.
      break;
    }
    const left = bars.slice(k - radius, k);
    const freshLow = left.every(p => b.l < p.l);
    const freshHigh = left.every(p => b.h > p.h);
    // Share the filtered visible sequence with the chart. Record observation
    // time, never backdate execution to the swing's wick.
    if (active && active.exitT === undefined && k > entryIndex) {
      const shown = visibleLiveSwings(bars.slice(Math.max(0, k + 1 - 400), k + 1), null, radius, undefined, undefined, strict30m);
      if ([...shown.confirmed, ...shown.live].some(p => p.t > active!.entryT &&
        p.kind === (active!.side === "BUY" ? "high" : "low"))) {
        active.exitT = b.t; active.exit = b.c; active.exitReason = "Fresh swing";
      }
    }
    // Outside bars are ambiguous: wait for an unambiguous extreme.
    // A rolling fractal-depth extreme is not necessarily a new swing extreme.
    // Keep Candle 1 and Candle 2 fixed through weaker pullbacks; only a new
    // outer wick replaces the provisional pivot and starts its own Candle 2.
    if (freshLow && !freshHigh && (!buy || b.l < buy.extreme)) buy = { index: k, side: "BUY", extreme: b.l };
    if (freshHigh && !freshLow && (!sell || b.h > sell.extreme)) sell = { index: k, side: "SELL", extreme: b.h };
  }
  // Forming candles never count toward the proper closed pullback or entries.
  return trades;
}

export function lastThirtyDayTrades(trades: SwingEntryTrade[], endT: number): SwingEntryTrade[] {
  const start = endT - SWING_HISTORY_DAYS * 86_400_000;
  return trades.filter(t => (t.exitT ?? endT) >= start);
}
