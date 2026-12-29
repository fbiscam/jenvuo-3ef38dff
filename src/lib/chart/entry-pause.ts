import type { SwingHistoryBar } from './swing-entry-history';

export type EntryPause = 'Monday open · Wait' | null;
export const MONDAY_PAUSE_HOURS = 2;
type ObservedSwing = { kind: 'high' | 'low'; confirmedT: number };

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

export function entryPause(closed: SwingHistoryBar[], _observed: ObservedSwing[], asset: string, decisionTime?: number): EntryPause {
  const last = closed.at(-1);
  if (!last) return null;
  const step = closed.length > 1 ? Math.max(0, last.t - closed.at(-2)!.t) : 0;
  if (mondayOpenPause(decisionTime ?? last.t + step, asset)) return 'Monday open · Wait';
  return null;
}
