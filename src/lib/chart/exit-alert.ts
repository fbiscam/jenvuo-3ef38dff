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

/** One sentence shared by the chart notice and the browser notification. */
export function exitNoticeText(trade: Pick<SwingEntryTrade, "side" | "exit" | "exitTurn">): string {
  const price = trade.exit ?? 0;
  return `Exit ${trade.side} now at ${price.toFixed(price < 10 ? 5 : 2)}: ${trade.exitTurn ? "1-candle turn" : `fresh ${trade.side === "BUY" ? "High" : "Low"} shown`}`;
}

/** Ask once, from a click, so exits can reach the user in a background tab. */
export function requestExitNotifications(): void {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "default") return;
  try { void Notification.requestPermission(); } catch { /* older browsers: the chart notice remains */ }
}

/** Browser notification for a fresh exit; silent because the chart already plays the chosen sound. */
export function showExitNotification(market: string, text: string, tag: string): void {
  if (typeof window === "undefined" || !("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const note = new Notification(`${market} · Exit now`, { body: text, tag, silent: true });
    note.onclick = () => { window.focus(); note.close(); };
  } catch { /* phones without page notifications keep the chart notice and sound */ }
}
