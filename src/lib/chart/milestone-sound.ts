import type { SwingEntryTrade } from "./swing-entry-history";
/** Sound only an active Entry or +1R state; first load is silent at the caller. */
export function milestoneSoundKey(trade: SwingEntryTrade | null | undefined): string | null {
  if (!trade || trade.exitT !== undefined) return null;
  return `${trade.entryT}:${trade.breakevenT === undefined ? "entry" : "breakeven"}`;
}

export type ChartSoundState = { series: string; ready: boolean; keys: Set<string> };
/** Loading/access restoration establishes a silent baseline, never an event.
 * A disappearing and reappearing trade cannot sound the same milestone twice. */
export function observeChartSound(previous: ChartSoundState | null, series: string, key: string | null, ready: boolean, fresh = true): { state: ChartSoundState; sound: boolean } {
  const sameSeries = previous?.series === series;
  const keys = new Set(sameSeries ? previous.keys : []);
  const baseline = !sameSeries || !previous.ready;
  const sound = ready && !baseline && fresh && key !== null && !keys.has(key);
  if (ready && key !== null) keys.add(key);
  return { state: { series, ready, keys }, sound };
}

export function freshMilestone(trade: SwingEntryTrade | null | undefined, now: number, step: number): boolean {
  if (!trade || trade.exitT !== undefined) return false;
  const time = trade.breakevenT ?? trade.entryT;
  // Entry times identify the closed decision candle; BE can be live on forming.
  const eventTime = trade.breakevenT === undefined ? time + step : time;
  return now >= eventTime && now - eventTime < (trade.breakevenT === undefined ? step : 2 * step);
}
