import type { SwingEntryTrade } from "./swing-entry-history";
import { playAlertSound } from "../alert-sound";

/** Key of a fresh-swing exit whose candle closed less than one candle ago; older exits never alert. */
export function exitAlertKey(trade: SwingEntryTrade | null | undefined, nowMs: number, stepMs: number): string | null {
  if (!trade || trade.exitReason !== "Fresh swing" || trade.exitT === undefined) return null;
  const closedAt = trade.exitT + (trade.exitOnForming ? 0 : stepMs);
  return nowMs >= closedAt && nowMs - closedAt < stepMs ? `${trade.entryT}:${trade.exitT}` : null;
}

/** Sound only for an exit that appears while the chart is open, never for the one already there on load. */
export function shouldSoundExit(previous: string | null | undefined, next: string | null): boolean {
  return previous !== undefined && next !== null && next !== previous;
}

/** Use the browser's selected preset; Muted keeps the visual notice only. */
export function playExitAlert(): void {
  playAlertSound();
}
