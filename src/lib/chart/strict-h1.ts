/** Display-only H1 confluence. These thresholds are not win probabilities. */
import { isHighProbabilityPriceAction, isHighProbabilitySweep } from "./high-probability";
import type { SwingPriceAction } from "./swing-price-action";
import type { SwingSweep } from "./swing-sweep";

export const H1_MIN_REVERSAL_PRESSURE = 60;

/** Prefer explicit asset:seconds identity; infer cadence for existing closed-bar callers. */
export function isH1Series(bars: { time: number }[], seriesKey?: string): boolean {
  if (seriesKey) return seriesKey.split(":").at(-1) === "3600";
  const gaps = bars.slice(-20).flatMap((b, i, recent) => {
    const previous = recent[i - 1];
    return previous && b.time > previous.time ? [b.time - previous.time] : [];
  }).sort((a, b) => a - b);
  return gaps.length > 0 && gaps[Math.floor(gaps.length / 2)] === 3600;
}

export function hasStrictH1Confluence(
  pa: SwingPriceAction | undefined,
  sweep: SwingSweep | undefined,
  kind: "high" | "low",
  buyerPressure: number | undefined,
): boolean {
  if (buyerPressure === undefined || !Number.isFinite(buyerPressure) || buyerPressure < 0 || buyerPressure > 100) return false;
  const reversalPressure = kind === "high" ? 100 - buyerPressure : buyerPressure;
  return isHighProbabilityPriceAction(pa) && isHighProbabilitySweep(sweep)
    && pa?.reactionBars === sweep?.reactionBars
    && reversalPressure >= H1_MIN_REVERSAL_PRESSURE;
}