import { newsEntryPaused, type EntryNewsEvent } from './news-entry-pause';
import { observeIssuedSignal, type IssuedSignal } from './issued-signal';
import type { SwingHistoryBar } from './swing-entry-history';
/** Calendar refresh can change eligibility, never reset an accepted trade's stop/exit. */
export function refreshIssuedForNews(previous: IssuedSignal | null, replayed: IssuedSignal | null, closed: SwingHistoryBar[], asset: string, intervalSeconds: number, events: readonly EntryNewsEvent[], ready: boolean): IssuedSignal | null {
  const retained = previous && !newsEntryPaused(previous.trade.entryT + intervalSeconds * 1000, asset, events) ? previous : null;
  if (!ready) return retained;
  return observeIssuedSignal(retained, replayed, closed);
}
