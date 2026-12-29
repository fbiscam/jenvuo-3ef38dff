import { scheduledEntryPause, mondayOpenPause } from './entry-pause';
import { advanceBreakeven } from './breakeven';
import { oneCandleExitTurn } from './confirmation-trade';
import { visibleLiveSwings } from './live-swings';
import type { SwingEntryTrade, SwingHistoryBar } from './swing-entry-history';

export type IssuedSignal = { trade: SwingEntryTrade; strategies: string[]; processedT?: number };

/** An issued entry is immutable. Later pivot invalidation cannot cancel its risk or result. */
export function advanceIssuedSignal(signal: IssuedSignal, closed: SwingHistoryBar[], forming: SwingHistoryBar | null = null, trailing = true): IssuedSignal {
  const trade = { ...signal.trade };
  if (trade.exitT !== undefined) return { ...signal, trade };
  for (let i = 0; i < closed.length; i++) {
    const bar = closed[i]!;
    if (bar.t <= Math.max(trade.entryT, signal.processedT ?? trade.entryT)) continue;
    advanceBreakeven(trade, bar, false, trailing);
    if (trade.exitT !== undefined) break;
    const turn = oneCandleExitTurn(closed, i, trade.side, trade.entryT);
    if (turn) {
      trade.exitT = bar.t; trade.exit = bar.c; trade.exitReason = 'Fresh swing'; trade.exitTurn = turn;
      break;
    }
    const seen = visibleLiveSwings(closed.slice(Math.max(0, i + 1 - 400), i + 1), null, 10, undefined, undefined, true);
    const kind = trade.side === 'BUY' ? 'high' : 'low';
    if ([...seen.confirmed, ...seen.live].some(p => p.kind === kind && p.t >= trade.entryT)) {
      trade.exitT = bar.t; trade.exit = bar.c; trade.exitReason = 'Fresh swing';
      break;
    }
  }
  if (forming && trade.exitT === undefined) advanceBreakeven(trade, forming, true, trailing);
  return { ...signal, trade, processedT: closed.at(-1)?.t ?? signal.processedT ?? trade.entryT };
}

/** Only a newer accepted entry replaces the last signal, never a missing/currently blocked pivot. */
export function observeIssuedSignal(previous: IssuedSignal | null, candidate: IssuedSignal | null, closed: SwingHistoryBar[]): IssuedSignal | null {
  const settled = previous ? advanceIssuedSignal(previous, closed) : null;
  if (!candidate || settled && candidate.trade.entryT <= settled.trade.entryT) return settled;
  return { trade: { ...candidate.trade }, strategies: [...candidate.strategies], processedT: closed.at(-1)?.t ?? candidate.trade.entryT };
}

/** Bounded cold-open replay; evaluates only closed prefixes, never future evidence or browser storage. */
export function replayLatestIssuedSignal<T extends { time: number; open: number; high: number; low: number; close: number }>(bars: T[], evaluate: (prefix: T[]) => IssuedSignal | null): IssuedSignal | null {
  let latest: IssuedSignal | null = null;
  const recentStart = Math.max(20, bars.length - 64);
  const scan = (start: number, end: number) => { for (let i = start; i < end; i++) {
    const prefix = bars.slice(Math.max(0, i + 1 - 400), i + 1);
    const closed = prefix.map(b => ({ t: b.time * 1000, o: b.open, h: b.high, l: b.low, c: b.close }));
    latest = observeIssuedSignal(latest, evaluate(prefix), closed);
  } };
  scan(recentStart, bars.length);
  if (!latest && recentStart > 20) {
    scan(Math.max(20, bars.length - 400), recentStart);
    scan(recentStart, bars.length);
  }
  return latest;
}
/** Display eligibility only: never changes or deletes an issued archive record. */
export function issuedSignalAllowed(signal: IssuedSignal | null, asset: string, stepSeconds: number): boolean {
  if (!signal) return false;
  if (stepSeconds < 1800 || stepSeconds > 86400) return true;
  const close = signal.trade.entryT + stepSeconds * 1000;
  return !scheduledEntryPause(close, asset, stepSeconds) && !mondayOpenPause(close, asset);
}
