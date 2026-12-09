/** Time-only points extend the axis without inventing future prices or candles. */
export function futureChartTimes(lastTime: number, stepSeconds: number): number[] {
  if (!Number.isFinite(lastTime) || !Number.isFinite(stepSeconds) || stepSeconds <= 0) return [];
  const count = Math.min(3000, Math.max(48, Math.ceil(48 * 3600 / stepSeconds)));
  return Array.from({ length: count }, (_, i) => lastTime + (i + 1) * stepSeconds);
}

export function candleChange(open: number, close: number) {
  const amount = close - open;
  return { amount, percent: open === 0 ? 0 : amount / open * 100 };
}