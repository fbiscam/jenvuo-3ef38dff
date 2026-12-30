import type { SwingEntryTrade } from "./chart/swing-entry-history";
import { ENTRY_STEP_MS, terminalEntryAllowed } from "./terminal-entry-email";
import type { FFEvent } from "./news-calendar.server";

/** Storage key of the shared Gold 30M snapshot the MT5 copier reads. */
export const BOT_SIGNAL_KEY = "xauusd-30m";
/** The scan runs every minute; an older snapshot can no longer open a trade. */
export const BOT_SIGNAL_FRESH_MS = 150_000;
/** A confirmed entry may be copied only shortly after its candle closed. */
export const BOT_ENTRY_MAX_AGE_MS = 5 * 60_000;

export type BotSignalSnapshot = {
  id: number; side: "BUY" | "SELL"; entry: number; sl: number; stop: number;
  confirmedAt: number; open: boolean; entryOk: boolean; r1: boolean; lockedR: number; exitReason: string | null;
};

/** Latest Terminal trade only: an older one is closed by the newer entry on the bot side too. */
export function botSignalSnapshot(trades: SwingEntryTrade[], now: number, events: FFEvent[] | null): BotSignalSnapshot | null {
  const trade = trades.at(-1);
  if (!trade) return null;
  const open = trade.exitT === undefined;
  return {
    id: Math.round(trade.entryT / 1000), side: trade.side, entry: trade.entry,
    sl: trade.initialSl ?? trade.sl, stop: trade.sl, confirmedAt: trade.entryT + ENTRY_STEP_MS, open,
    // Same session, weekly-open and USD-news rules as entry emails; unknown calendar blocks entries.
    entryOk: open && terminalEntryAllowed(trade, now, events),
    r1: trade.breakevenT !== undefined, lockedR: trade.lockedR ?? 0, exitReason: trade.exitReason ?? null,
  };
}

const price = (value: number) => Number(value.toFixed(3));

/** Flat wire body for the EA's small JSON reader; `enter` is the only permission to open. */
export function botSignalResponse(plan: string, snapshot: BotSignalSnapshot | null, updatedAt: number | null, now: number) {
  const fresh = updatedAt !== null && now - updatedAt >= 0 && now - updatedAt <= BOT_SIGNAL_FRESH_MS;
  if (!snapshot || !Number.isFinite(snapshot.entry) || !Number.isFinite(snapshot.sl) || snapshot.entry === snapshot.sl) {
    return { valid: true as const, plan, fresh, has_signal: false, enter: false };
  }
  const age = now - snapshot.confirmedAt;
  const sideOk = snapshot.side === "BUY" ? snapshot.sl < snapshot.entry : snapshot.sl > snapshot.entry;
  return {
    valid: true as const, plan, fresh, has_signal: true, sig_id: snapshot.id, side: snapshot.side,
    entry: price(snapshot.entry), sl: price(snapshot.sl), stop: price(snapshot.stop),
    open: snapshot.open, r1: snapshot.r1, locked_r: snapshot.lockedR,
    enter: fresh && sideOk && snapshot.open && snapshot.entryOk && age >= 0 && age <= BOT_ENTRY_MAX_AGE_MS,
    exit_reason: snapshot.exitReason ?? "",
  };
}
