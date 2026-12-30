import type { EntryNewsEvent } from './news-entry-pause';
import { advanceBreakeven } from "./breakeven";
import { entryPause } from './entry-pause';
import { isConfirmationEntrySpike } from './entry-spike';
import { FRACTAL_RADIUS, visibleLiveSwings } from "./live-swings";
import type { ConfirmationAnchor } from "./confirmation-30m";
import type { SwingEntryTrade, SwingHistoryBar } from "./swing-entry-history";

type ShownPivot = { t: number; kind: "high" | "low"; price?: number };

/** Display only: names the opposite swing (HH/LH or LL/HL) against the previous
 * swing of its kind. Never changes when or where a trade exits. */
export function exitSwingLabel(pivots: ShownPivot[], kind: "high" | "low", entryT: number, turn?: { t: number; price: number }): SwingEntryTrade["exitSwing"] {
  const priced = pivots.filter((p): p is ShownPivot & { price: number } => p.kind === kind && typeof p.price === "number").sort((a, b) => a.t - b.t);
  const exit = turn ?? priced.find(p => p.t >= entryT);
  if (!exit) return undefined;
  const previous = priced.filter(p => p.t < exit.t).at(-1);
  if (!previous) return undefined;
  return kind === "high" ? (exit.price < previous.price ? "LH" : "HH") : (exit.price > previous.price ? "HL" : "LL");
}
/** Only the newest evidence can own the live trade; older ones are history. */
const RECENT_ANCHORS = 3;

/** Exit-only local turn: one CLOSED reversal bar breaks the prior extreme
 * candle's opposite wick. This is not PA/Sweep entry evidence or a locked fractal. */
export function oneCandleExitTurn(closed: SwingHistoryBar[], index: number, side: "BUY" | "SELL", entryT: number) {
  const pivot = closed[index - 1], reaction = closed[index];
  if (!pivot || !reaction || pivot.t < entryT) return null;
  const left = closed.slice(Math.max(0, index - 4), index - 1);
  const low = side === "SELL";
  if (!left.length || !left.every(c => low ? c.l >= pivot.l : c.h <= pivot.h)) return null;
  if (low ? reaction.l <= pivot.l || reaction.c <= reaction.o || reaction.c <= pivot.h
    : reaction.h >= pivot.h || reaction.c >= reaction.o || reaction.c >= pivot.l) return null;
  return { t: pivot.t, price: low ? pivot.l : pivot.h, kind: low ? "low" as const : "high" as const };
}

/**
 * Swing-to-swing trade from strict closed-candle evidence: enter at the close
 * of the candle that confirmed Price Action / Sweep on a fresh High or Low,
 * stop at the confirming entry candle's low (BUY) or high (SELL), exit the moment the next opposite High/Low is
 * displayed. Display guidance only; never a fixed target.
 */
export function confirmationTrade(
  closed: SwingHistoryBar[], anchors: ConfirmationAnchor[], shown: ShownPivot[],
  forming: SwingHistoryBar | null = null, radius = FRACTAL_RADIUS, breakeven = false,
  history?: SwingEntryTrade[],
  signalAsset?: string,
  trailing = false,
  intervalSeconds?: number,
  newsEvents: readonly EntryNewsEvent[] = [],
): SwingEntryTrade | null {
  // Select entries using the original strategy, never a shortened BE exit.
  if (breakeven) {
    const baselines: SwingEntryTrade[] = [];
    const baseline = confirmationTrade(closed, anchors, shown, forming, radius, false, baselines, signalAsset, false, intervalSeconds, newsEvents);
    if (!baseline) return null;
    const guidedTrades = (history ? baselines : [baseline]).map(baseline => {
    const guided: SwingEntryTrade = { t: baseline.t, entryT: baseline.entryT, side: baseline.side, entry: baseline.entry, sl: baseline.sl };
    for (const bar of closed) {
      if (baseline.exitT !== undefined && bar.t > baseline.exitT) break;
      advanceBreakeven(guided, bar, false, trailing);
      if (guided.exitT !== undefined) break;
    }
    if (guided.exitT === undefined && forming && (baseline.exitT === undefined || forming.t <= baseline.exitT)) advanceBreakeven(guided, forming, true, trailing);
    if (guided.exitT === undefined && baseline.exitT !== undefined) {
      guided.exitT = baseline.exitT; guided.exit = baseline.exit;
      guided.exitReason = baseline.exitReason; guided.exitTurn = baseline.exitTurn;
      if (baseline.exitSwing) guided.exitSwing = baseline.exitSwing;
      guided.exitOnForming = baseline.exitOnForming;
    }
    return guided;
    });
    history?.push(...guidedTrades);
    return guidedTrades.at(-1) ?? null;
  }
  let trade: SwingEntryTrade | null = null;
  const recent = anchors.filter(a => !isConfirmationEntrySpike(closed, closed.findIndex(c => c.t === a.confirmedT)))
    .sort((a, b) => a.confirmedT - b.confirmedT).slice(-RECENT_ANCHORS);
  for (const a of recent) {
    const index = closed.findIndex(c => c.t === a.confirmedT);
    const bar = closed[index];
    if (!bar) continue;
    if (signalAsset && entryPause(closed.slice(0, index + 1), anchors, signalAsset, undefined, intervalSeconds, newsEvents)) continue;
    const side = a.kind === "low" ? "BUY" : "SELL";
    const pivotIndex = closed.findIndex(c => c.t === a.t);
    const reference = pivotIndex >= 0 ? closed[pivotIndex + 1] : undefined;
    if (!reference || pivotIndex + 1 > index) continue;
    const sl = side === "BUY" ? bar.l : bar.h;
    // Never draw a stop on the wrong side of the confirming entry close.
    if (side === "BUY" ? bar.c <= sl : bar.c >= sl) continue;
    if (trade) {
      if (trade.exitT === undefined) {
        if (trade.side === side) continue;
        trade.exitT = bar.t; trade.exit = bar.c; trade.exitReason = "Opposite entry";
      } else if (trade.exitT > bar.t) continue;
    }
    const next: SwingEntryTrade = { t: a.t, entryT: bar.t, side, entry: bar.c, sl };
    const exitKind = side === "BUY" ? "high" : "low";
    for (let k = index + 1; k < closed.length; k++) {
      const c = closed[k];
      if (!c) continue;
      // Stops come first: OHLC cannot prove the order inside one candle.
      if ((side === "BUY" ? c.l <= next.sl : c.h >= next.sl)) {
        next.exitT = c.t; next.exit = side === "BUY" ? Math.min(c.o, next.sl) : Math.max(c.o, next.sl); next.exitReason = "SL";
        break;
      }
      const turn = oneCandleExitTurn(closed, k, side, next.entryT);
      if (turn) {
        next.exitT = c.t; next.exit = c.c; next.exitReason = "Fresh swing";
        next.exitTurn = turn;
        const seen = visibleLiveSwings(closed.slice(Math.max(0, k + 1 - 400), k + 1), null, radius, undefined, undefined, true);
        const label = exitSwingLabel([...seen.confirmed, ...seen.live], exitKind, next.entryT, turn);
        if (label) next.exitSwing = label;
        break;
      }
      // Same displayed sequence the chart had when this candle closed.
      const seen = visibleLiveSwings(closed.slice(Math.max(0, k + 1 - 400), k + 1), null, radius, undefined, undefined, true);
      if ([...seen.confirmed, ...seen.live].some(p => p.kind === exitKind && p.t >= next.entryT)) {
        next.exitT = c.t; next.exit = c.c; next.exitReason = "Fresh swing";
        const label = exitSwingLabel([...seen.confirmed, ...seen.live], exitKind, next.entryT);
        if (label) next.exitSwing = label;
        break;
      }
    }
    trade = next;
    history?.push(next);
  }
  if (trade && trade.exitT === undefined && forming) {
    const exitKind = trade.side === "BUY" ? "high" : "low";
    const entryT = trade.entryT;
    if ((trade.side === "BUY" ? forming.l <= trade.sl : forming.h >= trade.sl)) {
      trade.exitT = forming.t; trade.exit = trade.sl; trade.exitReason = "SL"; trade.exitOnForming = true;
    } else if (shown.some(p => p.kind === exitKind && p.t >= entryT)) {
      trade.exitT = forming.t; trade.exit = forming.c; trade.exitReason = "Fresh swing"; trade.exitOnForming = true;
      const label = exitSwingLabel(shown, exitKind, entryT);
      if (label) trade.exitSwing = label;
    }
  }
  return trade;
}
