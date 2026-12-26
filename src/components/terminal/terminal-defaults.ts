import type { IndicatorId } from "./indicator-specs";

/** Clean first-run and Restore defaults setup; saved user choices still win. */
export const DEFAULT_TERMINAL_TIMEFRAME = "30m";
export const DEFAULT_TERMINAL_INDICATORS: IndicatorId[] = [];

/** Retired strategies stay off even when an older saved chart enables them. */
export function withoutZoneStrategies<T extends object>(toggles: T) {
  return { ...toggles, sdZones: false, sdStrategy: false, sdHistory: false, sdPlan: false };
}
