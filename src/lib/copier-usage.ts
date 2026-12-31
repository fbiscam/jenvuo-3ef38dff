/** UTC calendar-day window: includes today and the preceding 6/39 days. */
export function copierUsageDays(value: unknown): 7 | 40 { return Number(value) === 40 ? 40 : 7; }
export function copierUsageWindow(days: 7 | 40, now = Date.now()) {
 const day = new Date(now); day.setUTCHours(0, 0, 0, 0);
 return { start: new Date(day.getTime() - (days - 1) * 86400000).toISOString(), end: new Date(day.getTime() + 86400000).toISOString() };
}
