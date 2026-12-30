import { newsEntryPaused, type EntryNewsEvent } from './news-entry-pause';
import type { SwingHistoryBar } from './swing-entry-history';

export type EntryPause = 'Monday open · Wait' | 'Session pause · Wait' | 'News pause · Wait' | null;
export const MONDAY_PAUSE_HOURS = 2;
type ObservedSwing = { kind: 'high' | 'low'; confirmedT: number };

/** Fixed Pakistan-time windows, start inclusive/end exclusive. Entry only:
 * existing positions still run their original stop, breakeven and exits. */
export const ENTRY_TIME_WINDOWS_PKT: Readonly<Record<string, readonly (readonly [number, number])[]>> = {
  XAUUSD: [[0, 6], [12, 15]],
  EURUSD: [[21, 24], [0, 3]],
};
export function scheduledEntryPause(time: number, asset: string, intervalSeconds: number): boolean {
  if (!Number.isFinite(time) || !Number.isFinite(intervalSeconds) || intervalSeconds < 1800 || intervalSeconds > 86400) return false;
  const hour = (new Date(time).getUTCHours() + 5) % 24;
  return ENTRY_TIME_WINDOWS_PKT[asset]?.some(([start, end]) => hour >= start && hour < end) ?? false;
}

/** Markets with a weekly open (Gold and EUR/USD share the New York 17:00
 * Sunday reference, DST-aware); BTC trades 24/7 and never pauses.
 * Millisecond timestamps throughout, like the confirmation engine. */
export const WEEKLY_OPEN_ASSETS = new Set(['XAUUSD', 'EURUSD']);
export function mondayOpenPause(time: number, asset: string): boolean {
  if (!WEEKLY_OPEN_ASSETS.has(asset) || !Number.isFinite(time)) return false;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', weekday: 'short', hour: 'numeric',
    minute: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date(time));
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value;
  const minute = Number(value('hour')) * 60 + Number(value('minute'));
  return value('weekday') === 'Sun' && minute >= 17 * 60 && minute < (17 + MONDAY_PAUSE_HOURS) * 60;
}

export function entryPause(closed: SwingHistoryBar[], _observed: ObservedSwing[], asset: string, decisionTime?: number, intervalSeconds?: number, newsEvents: readonly EntryNewsEvent[] = []): EntryPause {
  const last = closed.at(-1);
  if (!last) return null;
  // A weekend/holiday gap is not the candle interval. Use recent observed
  // spacing so a reopening candle is judged at its close, not days later.
  const recent = closed.slice(-20);
  const intervals = new Map<number, number>();
  for (let i = 1; i < recent.length; i++) {
    const interval = recent[i]!.t - recent[i-1]!.t;
    if (interval > 0) intervals.set(interval, (intervals.get(interval) ?? 0) + 1);
  }
  // Modal spacing also ignores one shortened session/DST bucket.
  const step = intervalSeconds !== undefined ? intervalSeconds * 1000 : [...intervals].sort((a,b) => b[1]-a[1] || a[0]-b[0])[0]?.[0] ?? 0;
  const time = decisionTime ?? last.t + step;
  if (step >= 1800_000 && step <= 86400_000 && newsEntryPaused(time, asset, newsEvents)) return 'News pause · Wait';
  if (mondayOpenPause(time, asset)) return 'Monday open · Wait';
  if (scheduledEntryPause(time, asset, step / 1000)) return 'Session pause · Wait';
  return null;
}
