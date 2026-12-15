/** Display-only activity windows; never changes Terminal strategy/session rules. */
export type KillzoneMarket = "XAUUSD" | "EURUSD" | "BTCUSD" | "NIFTY" | "GBPUSD" | "NASDAQ";
export type ActivityWindow = { name: string; start: number; end: number };
export type MarketSchedule = { key: KillzoneMarket; name: string; category: "Metals" | "Forex" | "Crypto" | "Indices"; region: string; clock: string; windows: ActivityWindow[] };
const fx = [{ name: "London killzone", start: 7, end: 10 }, { name: "New York AM", start: 12, end: 15 }];
export const KILLZONE_MARKETS: MarketSchedule[] = [
  { key: "XAUUSD", name: "Gold / US Dollar", category: "Metals", region: "London / New York", clock: "UTC", windows: fx },
  { key: "EURUSD", name: "Euro / US Dollar", category: "Forex", region: "London / New York", clock: "UTC", windows: fx },
  { key: "BTCUSD", name: "Bitcoin / US Dollar", category: "Crypto", region: "Global · 24/7", clock: "UTC", windows: [{ name: "Asian activity", start: 0, end: 4 }, { name: "New York activity", start: 13, end: 16 }] },
  { key: "NIFTY", name: "Nifty 50", category: "Indices", region: "India · NSE", clock: "Asia/Kolkata", windows: [{ name: "Opening activity", start: 9.25, end: 10.5 }, { name: "Closing activity", start: 14, end: 15.5 }] },
  { key: "GBPUSD", name: "Pound / US Dollar", category: "Forex", region: "London / New York", clock: "UTC", windows: fx },
  { key: "NASDAQ", name: "Nasdaq 100", category: "Indices", region: "United States · Cash session", clock: "America/New_York", windows: [{ name: "New York AM", start: 9.5, end: 11 }, { name: "New York PM", start: 14, end: 16 }] },
];
export function clockParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" }).formatToParts(date);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "0";
  return { hour: Number(get("hour")) + Number(get("minute")) / 60 + Number(get("second")) / 3600, day: get("weekday") };
}
export function marketOpen(market: MarketSchedule, date: Date) {
  if (market.key === "BTCUSD") return true;
  const { hour, day } = clockParts(date, market.clock);
  if (market.key === "NIFTY" || market.key === "NASDAQ") return day !== "Sat" && day !== "Sun" && hour >= (market.key === "NIFTY" ? 9.25 : 9.5) && hour < (market.key === "NIFTY" ? 15.5 : 16);
  return day !== "Sat" && !(day === "Fri" && hour >= 22) && !(day === "Sun" && hour < 22);
}
export function activityState(market: MarketSchedule, date: Date) {
  const open = marketOpen(market, date);
  const { hour } = clockParts(date, market.clock);
  const active = open ? market.windows.find(w => hour >= w.start && hour < w.end) : undefined;
  const next = market.windows.map(w => ({ name: w.name, hours: (w.start - hour + 24) % 24 || 24 })).sort((a,b) => a.hours - b.hours)[0];
  return { open, active, next, hour };
}
export function formatHour(hour: number) { return `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`; }
/** Converts today's source-clock wall time to an instant, including US daylight saving. */
export function windowInstant(hour: number, market: MarketSchedule, now: Date) {
  const current = clockParts(now, market.clock).hour;
  return new Date(now.getTime() + (hour - current) * 3600000);
}
