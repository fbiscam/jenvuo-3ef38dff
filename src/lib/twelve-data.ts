export type SpotBar = { time: number; open: number; high: number; low: number; close: number; volume: number };

/** Twelve Data is requested in UTC; retain provider OHLC without scaling or gap filling. */
export function parseTwelveDataBars(data: unknown): SpotBar[] {
  const body = data as { status?: string; values?: Array<Record<string, string>> };
  if (body?.status !== "ok" || !Array.isArray(body.values)) throw new Error("Twelve Data Gold feed unavailable");
  const bars = body.values.map(row => ({
    time: Date.parse(`${row.datetime.replace(" ", "T")}Z`) / 1000,
    open: Number(row.open), high: Number(row.high), low: Number(row.low), close: Number(row.close), volume: 0,
  })).filter(bar => [bar.time, bar.open, bar.high, bar.low, bar.close].every(Number.isFinite)
    && bar.time > 0 && bar.low > 0 && bar.high >= Math.max(bar.open, bar.close)
    && bar.low <= Math.min(bar.open, bar.close));
  const unique = new Map(bars.map(bar => [bar.time, bar]));
  return [...unique.values()].sort((a, b) => a.time - b.time);
}