import type { SwingEntryTrade } from "./swing-entry-history";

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

let audio: AudioContext | null = null;
/** Three short beeps. Browsers keep sound blocked until the page has been clicked once. */
export function playExitAlert(): void {
  if (typeof window === "undefined" || typeof window.AudioContext === "undefined") return;
  try {
    audio ??= new window.AudioContext();
    const ctx = audio;
    void ctx.resume();
    for (let i = 0; i < 3; i++) {
      const start = ctx.currentTime + i * 0.28;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    }
  } catch {
    // Sound is best-effort; the on-chart notice still shows.
  }
}
