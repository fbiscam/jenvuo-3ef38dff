/** Reference spot Gold/FX schedule, not a guarantee of a broker's execution hours.
 * Verified 25 Dec 2026: https://www.oanda.com/sg-en/trading/holiday-trading-hours/
 * FX differences: https://www.oanda.com/us-en/trading/holiday-trading-hours/
 * Only dated, published exceptions are applied; US bank holidays are not assumed closed.
 */
export type MarketSession = { closed: boolean; holiday: boolean; reason: string | null };
type Exception = { date: string; name: string; gold: number; fx: number; reopen?: number };
const EXCEPTIONS: Exception[] = [
  { date: "2026-04-02", name: "Good Friday holiday", gold: 16 * 60 + 59, fx: 1440 },
  { date: "2026-04-03", name: "Good Friday", gold: 0, fx: 1440 },
  { date: "2026-05-25", name: "Memorial Day", gold: 14 * 60 + 29, fx: 1440, reopen: 18 * 60 + 5 },
  { date: "2026-06-19", name: "Juneteenth", gold: 12 * 60 + 59, fx: 1440 },
  { date: "2026-07-03", name: "Independence Day holiday", gold: 12 * 60 + 59, fx: 1440 },
  { date: "2026-09-07", name: "Labor Day", gold: 14 * 60 + 29, fx: 1440, reopen: 18 * 60 + 1 },
  { date: "2026-11-26", name: "Thanksgiving Day", gold: 14 * 60 + 29, fx: 1440, reopen: 18 * 60 + 1 },
  { date: "2026-11-27", name: "Thanksgiving holiday", gold: 14 * 60 + 44, fx: 1440 },
  { date: "2026-12-24", name: "Christmas Eve", gold: 13 * 60 + 44, fx: 16 * 60 + 59 },
  { date: "2026-12-25", name: "Christmas Day", gold: 0, fx: 0 },
  { date: "2026-12-31", name: "New Year's Eve", gold: 16 * 60 + 59, fx: 16 * 60 + 59 },
  { date: "2027-01-01", name: "New Year's Day", gold: 0, fx: 0 },
  { date: "2027-01-18", name: "Martin Luther King Jr. Day", gold: 14 * 60 + 29, fx: 1440, reopen: 18 * 60 + 1 },
];
export function marketSession(now: Date, asset: string = "XAUUSD"): MarketSession {
  if (asset === "BTCUSD") return { closed: false, holiday: false, reason: null };
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value ?? "";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  const minute = Number(get("hour")) * 60 + Number(get("minute"));
  const exception = EXCEPTIONS.find(e => e.date === date);
  const cutoff = asset === "EURUSD" ? exception?.fx : exception?.gold;
  if (exception && cutoff !== undefined && minute >= cutoff && (exception.reopen === undefined || minute < exception.reopen)) {
    return { closed: true, holiday: true, reason: exception.name };
  }
  const day = get("weekday");
  const weekend = day === "Sat" || (day === "Fri" && minute >= 17 * 60) || (day === "Sun" && minute < 17 * 60);
  return { closed: weekend, holiday: false, reason: weekend ? "Weekend" : null };
}

/** Only published Gold exceptions, not generic bank holidays. Date is YYYY-MM-DD. */
export function isVerifiedGoldHoliday(date:string):boolean { return EXCEPTIONS.some(e=>e.date===date&&e.gold<1440); }
