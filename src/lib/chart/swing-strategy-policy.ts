/** Shared menu/renderer availability; unrelated strategy and asset gates stay intact. */
export const SWING_STRATEGY_TIMEFRAMES = new Set(["15m", "30m", "45m", "1h", "4h"]);
export const SWING_EXIT_HINT = "When you see the next opposite High/Low, exit immediately.";
/** The retired swing trade overlay stays off even for previously saved settings. */
export function withoutSwingTrade<T extends { swingBreak?: boolean; swingPlan?: boolean; earlyEntry?: boolean }>(toggles: T) {
  return { ...toggles, swingBreak: false, swingPlan: false, earlyEntry: false };
}

/** Same strict closed-candle evidence on the owner-selected chart intervals. */
export const STRICT_SWING_CONFIRMATION_SECONDS = new Set([1800, 2700, 3600, 14400]);
