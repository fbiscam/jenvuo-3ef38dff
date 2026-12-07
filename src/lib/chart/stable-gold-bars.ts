import type { OhlcvBar } from "./indicators";

/** Keep one observed history scale; never rewrite already closed chart candles. */
export function stabilizeGoldBars(previous: OhlcvBar[], incoming: OhlcvBar[], step: number, now: number): OhlcvBar[] {
  if (!incoming.length) return previous;
  const old = new Map(previous.map((b) => [b.time, b]));
  // Only undo a uniform server rescale, not a genuine provider OHLC revision.
  const ratios = incoming.flatMap((b) => {
    const p = old.get(b.time);
    if (!p || (p.time + step) * 1000 > now || p === previous.at(-1)) return [];
    return [p.open / b.open, p.high / b.high, p.low / b.low, p.close / b.close];
  }).filter((r) => Number.isFinite(r) && r > 0);
  const sorted = [...ratios].sort((a, b) => a - b);
  const ratio = sorted[Math.floor(sorted.length / 2)] ?? 1;
  const scale = ratios.length >= 12 && ratios.every((r) => Math.abs(r / ratio - 1) < 0.00001) ? ratio : 1;
  return incoming.map((b) => {
    const p = old.get(b.time);
    // The previous tail gets its final server OHLC once before it is frozen.
    if (p && p !== previous.at(-1) && (p.time + step) * 1000 <= now) return p;
    const forming = (b.time + step) * 1000 > now;
    const close = forming ? b.close : b.close * scale;
    const open = forming && p ? p.open : b.open * scale;
    return {
      ...b, open, close,
      high: Math.max(b.high * scale, open, close, forming && p ? p.high : -Infinity),
      low: Math.min(b.low * scale, open, close, forming && p ? p.low : Infinity),
    };
  });
}