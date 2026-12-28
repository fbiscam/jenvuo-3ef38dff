/** Shared menu/renderer availability; unrelated strategy and asset gates stay intact. */
export const SWING_STRATEGY_TIMEFRAMES = new Set(["15m", "30m", "45m", "1h", "2h", "3h", "4h", "6h", "12h", "1d"]);
export const SWING_EXIT_HINT = "When you see the next opposite High/Low, exit immediately.";
/** The retired wick-retest swing overlay stays off even for saved settings;
 * only the confirmation entry (PA/Sweep evidence) may own Entry/SL lines. */
export function withoutSwingTrade<T extends { swingBreak?: boolean; swingPlan?: boolean; earlyEntry?: boolean }>(toggles: T, confirmationEntry = false) {
  return { ...toggles, swingBreak: confirmationEntry, swingPlan: false, earlyEntry: false };
}

/** Same strict closed-candle evidence on the owner-selected chart intervals. */
export const STRICT_SWING_CONFIRMATION_SECONDS = new Set([1800, 2700, 3600, 7200, 10800, 14400, 21600, 43200, 86400]);

/** Entry at the confirming close, SL at the next candle's wick, exit at the next opposite High/Low. */
export const CONFIRMATION_ENTRY_TIMEFRAMES = new Set(["30m", "45m", "1h", "2h", "3h", "4h", "6h", "12h", "1d"]);
export const STEP_TRAILING_SECONDS = STRICT_SWING_CONFIRMATION_SECONDS;
export const CONFIRMATION_ENTRY_HINT = "Confirmed PA/Sweep · Opposite exit · No fixed TP";
