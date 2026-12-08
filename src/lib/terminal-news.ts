import type { NewsEvent } from "./news-split";
/** Reminders remain inside their chart section, from 30 minutes before to 5 after release. */
export function terminalNewsReminder(events: NewsEvent[], now: number): string | null {
  const event = events.find(e => { const minutes = (Date.parse(e.date) - now) / 60_000; return minutes > -5 && minutes <= 30; });
  if (!event) return null;
  const minutes = (Date.parse(event.date) - now) / 60_000;
  return `${minutes <= 0 ? "Releasing now" : `In ${Math.max(1, Math.ceil(minutes))} min`}: ${event.country} ${event.title} · ${event.impact} impact`;
}
