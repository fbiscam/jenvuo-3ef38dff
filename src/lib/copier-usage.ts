/** UTC calendar-day window: includes today and the preceding 6/39 days. */
export function copierUsageDays(value: unknown): 7 | 40 { return Number(value) === 40 ? 40 : 7; }
export function copierUsageWindow(days: 7 | 40, now = Date.now()) {
 const day = new Date(now); day.setUTCHours(0, 0, 0, 0);
 return { start: new Date(day.getTime() - (days - 1) * 86400000).toISOString(), end: new Date(day.getTime() + 86400000).toISOString() };
}

/** Fixed thirty-day UTC profit history; missing report days have no closed deals. */
export function copierProfitHistory(rows: { day: string; net: number; deals: number }[], now = Date.now()) {
 const today = new Date(now); today.setUTCHours(0, 0, 0, 0);
 const reports = new Map(rows.map(row => [row.day.slice(0, 10), row]));
 return Array.from({ length: 30 }, (_, i) => {
  const day = new Date(today.getTime() - (29 - i) * 86400000).toISOString().slice(0, 10);
  const row = reports.get(day);
  return { day, net: row?.net ?? 0, deals: row?.deals ?? 0 };
 });
}
