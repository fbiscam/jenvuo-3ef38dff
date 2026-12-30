import { impactLevel, pairsFor } from '../pair-news';

export type EntryNewsEvent = { date: string; country: string; impact: string };
export const NEWS_ENTRY_PAUSE_MINUTES = 30;
/** Inclusive ±30 minute window. Calendar impact, never AI direction, controls entry. */
export function newsEntryPaused(time: number, asset: string, events: readonly EntryNewsEvent[]): boolean {
  if (!Number.isFinite(time)) return false;
  return events.some(event => {
    const impact = impactLevel(event.impact);
    const release = Date.parse(event.date);
    return impact === 'High' && pairsFor(event.country, impact).some(pair => pair === asset)
      && Number.isFinite(release) && Math.abs(time - release) <= NEWS_ENTRY_PAUSE_MINUTES * 60_000;
  });
}
