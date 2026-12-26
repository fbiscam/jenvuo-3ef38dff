/** Only future, unreleased high-impact events belong on the News page. */
export function isUpcomingHighImpact(event: { date: string; impact: string; actual?: number | null }, now: number): boolean {
  return event.impact === "High" && event.actual == null && Date.parse(event.date) > now;
}
/** Keep newly released rows for two hours so actual-data analysis remains readable. */
export function isVisibleNewsEvent(event: { date: string; impact: string }, now: number): boolean {
  return event.impact === "High" && Date.parse(event.date) >= now - 2 * 3600_000;
}
