import type { SwingHistoryBar } from './swing-entry-history';

export type EntryPause = 'Choppy / Wait' | 'Monday open · Wait' | null;
export const MONDAY_PAUSE_HOURS = 3;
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

/** Only the closed prefix observed at the entry decision may veto that entry.
 * Low directional progress alone is not enough: repeated reversals are required. */
export function choppyMarket(closed: SwingHistoryBar[], observed: ObservedSwing[] = []): boolean {
  const recent = closed.slice(-8);
  if (recent.length < 8) return false;
  let travel = 0, flips = 0, lastSign = 0, overlaps = 0;
  for (let i = 1; i < recent.length; i++) {
    const a = recent[i - 1]!, b = recent[i]!;
    const delta = b.c - a.c, sign = Math.sign(delta);
    travel += Math.abs(delta);
    if (sign && lastSign && sign !== lastSign) flips++;
    if (sign) lastSign = sign;
    const smaller = Math.min(a.h - a.l, b.h - b.l);
    if (smaller > 0 && Math.min(a.h, b.h) - Math.max(a.l, b.l) >= smaller * 0.65) overlaps++;
  }
  if (!travel) return false; // flat feed is not evidence of alternating swings
  const efficiency = Math.abs(recent.at(-1)!.c - recent[0]!.c) / travel;
  if (efficiency <= 0.25 && flips >= 4 && overlaps >= 5) return true;
  const last = closed.at(-1)!, start = closed.at(-12)?.t ?? closed[0]!.t;
  const swings = observed.filter(p => p.confirmedT >= start && p.confirmedT <= last.t)
    .sort((a, b) => a.confirmedT - b.confirmedT);
  let turns = 0;
  for (let i = 1; i < swings.length; i++) {
    if (swings[i]!.confirmedT > swings[i - 1]!.confirmedT && swings[i]!.kind !== swings[i - 1]!.kind) turns++;
  }
  // Rapid alternating turns can be noisy even while the larger leg trends.
  // Require overlapping candles too, not merely a normal High/Low alternation.
  const tightStart = recent.at(-6)!.t;
  const tight = swings.filter(s => s.confirmedT >= tightStart);
  let tightTurns = 0;
  for (let i = 1; i < tight.length; i++) {
    if (tight[i]!.confirmedT > tight[i - 1]!.confirmedT && tight[i]!.kind !== tight[i - 1]!.kind) tightTurns++;
  }
  if (tightTurns >= 3 && overlaps >= 3) return true;
  if (flips >= 4 && overlaps >= 3 && efficiency <= 0.6) return true;
  return turns >= 3 && efficiency <= 0.45;
}

export function entryPause(closed: SwingHistoryBar[], observed: ObservedSwing[], asset: string, decisionTime?: number): EntryPause {
  const last = closed.at(-1);
  if (!last) return null;
  const step = closed.length > 1 ? Math.max(0, last.t - closed.at(-2)!.t) : 0;
  if (mondayOpenPause(decisionTime ?? last.t + step, asset)) return 'Monday open · Wait';
  return choppyMarket(closed, observed) ? 'Choppy / Wait' : null;
}