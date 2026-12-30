import type { SwingEntryTrade } from "./chart/swing-entry-history";
import { mondayOpenPause, scheduledEntryPause } from "./chart/entry-pause";
import type { FFEvent } from "./news-calendar.server";

export const ENTRY_STEP_MS = 30 * 60_000;

/** Entry only: unavailable/currently unverifiable calendar blocks new mail, not exits. */
export function terminalEntryAllowed(trade: SwingEntryTrade, now: number, events: FFEvent[] | null): boolean {
  const closedAt = trade.entryT + ENTRY_STEP_MS;
  if ([closedAt, now].some(t => scheduledEntryPause(t, 'XAUUSD', 1800) || mondayOpenPause(t, 'XAUUSD'))) return false;
  if (!events) return false;
  const week = (time: number) => {
    const date = new Date(time); date.setUTCHours(0, 0, 0, 0);
    return date.getTime() - date.getUTCDay() * 86400000;
  };
  if (week(closedAt) !== week(now)) return false;
  return !events.some(event => {
    if (event.country !== 'USD' || event.impact.toLowerCase() !== 'high') return false;
    const at = Date.parse(event.date);
    return !Number.isFinite(at) || [closedAt, now].some(t => Math.abs(t - at) <= 30 * 60_000);
  });
}

export function rrEmailEligible(milestone: { t: number; live: boolean }, enabled: boolean, enabledAt: string | null, now: number): boolean {
  const observedAt = milestone.t + (milestone.live ? 0 : ENTRY_STEP_MS);
  const since = enabledAt ? Date.parse(enabledAt) : NaN;
  return enabled && Number.isFinite(since) && observedAt >= since && observedAt <= now && now - observedAt < 2 * ENTRY_STEP_MS;
}

/** Milestone-relative claims also respect consent switched on during an older trade. */
export function rrClaimAt(trade: SwingEntryTrade, r: number): string {
  const at = trade.rrMilestones?.find(m => m.r === r)?.t ?? trade.breakevenT ?? trade.entryT;
  return r === 1 ? breakevenClaimAt(trade) : new Date(at + 2000 + r).toISOString();
}

export function rrEmail(trade: SwingEntryTrade, r: number) {
  const risk = Math.abs(trade.entry - (trade.initialSl ?? trade.sl));
  const direction = trade.side === 'BUY' ? 1 : -1;
  const stepSl = trade.entry + direction * Math.max(0, r - 1) * risk;
  const sl = trade.side === 'BUY' ? Math.max(stepSl, trade.sl) : Math.min(stepSl, trade.sl);
  return { ...breakevenEmail(trade), r, sl: sl.toFixed(2), lockedR: Math.max(r - 1, trade.lockedR ?? 0) };
}

/** Live +1R can notify during its forming candle; closed evidence uses its close time. */
export function breakevenEmailEligible(trade: SwingEntryTrade, enabled: boolean, enabledAt: string | null, now: number, formingT?: number): boolean {
  if (trade.breakevenT === undefined) return false;
  const observedAt = trade.breakevenT + (trade.breakevenT === formingT ? 0 : ENTRY_STEP_MS);
  const since = enabledAt ? Date.parse(enabledAt) : NaN;
  return enabled && Number.isFinite(since) && observedAt >= since && observedAt <= now && now - observedAt < 2 * ENTRY_STEP_MS;
}

/** Use the milestone candle for consent; distinct from entry and +1 second exit claims. */
export function breakevenClaimAt(trade: SwingEntryTrade): string {
  return new Date((trade.breakevenT ?? trade.entryT) + 2000).toISOString();
}

export function breakevenEmail(trade: SwingEntryTrade) {
  return { side: trade.side, entry: trade.entry.toFixed(2), sl: trade.sl.toFixed(2),
    initialSl: (trade.initialSl ?? trade.sl).toFixed(2), partialClosePercent: 70, remainingPercent: 30,
    exited: trade.exitT !== undefined, exitReason: trade.exitReason ?? null };
}

/** Only newly closed entries since opt-in; never mail a backtest on activation. */
export function entryEmailEligible(trade: SwingEntryTrade, enabled: boolean, enabledAt: string | null, now: number): boolean {
  // Never tell a recipient/bot to open a trade that already exited in this scan.
  if (trade.exitT !== undefined) return false;
  const closedAt = trade.entryT + ENTRY_STEP_MS;
  const since = enabledAt ? Date.parse(enabledAt) : NaN;
  return enabled && Number.isFinite(since) && closedAt >= since && closedAt <= now && now - closedAt < 2 * ENTRY_STEP_MS;
}

export const EXIT_RULE_TEXT = "Exit immediately when a fresh opposite swing first appears after a proper closed pullback (HH/LH for a BUY, LL/HL for a SELL), unless SL is hit first. No fixed TP price. Estimated TP is a reference, not guaranteed.";

/** Both a fresh-swing exit and a newly confirmed opposite entry end the strategy trade. */
export function exitEmailEligible(trade: SwingEntryTrade, enabled: boolean, enabledAt: string | null, now: number): boolean {
  if (!trade.exitReason || trade.exitT === undefined) return false;
  const observedAt = trade.exitT + (trade.exitOnForming ? 0 : ENTRY_STEP_MS);
  const since = enabledAt ? Date.parse(enabledAt) : NaN;
  return enabled && Number.isFinite(since) && observedAt >= since && observedAt <= now && now - observedAt < 2 * ENTRY_STEP_MS;
}

/** Delivery-claim time of an exit: one second inside its candle, so it can never equal an entry claim (candle open). */
export function exitClaimAt(trade: SwingEntryTrade): string {
  return new Date((trade.exitT ?? trade.entryT) + 1000).toISOString();
}

export function exitEmail(trade: SwingEntryTrade) {
  const fmt = (price: number) => price.toFixed(2);
  const exit = trade.exit ?? trade.entry;
  return {
    side: trade.side, entry: fmt(trade.entry), sl: fmt(trade.initialSl ?? trade.sl), exit: fmt(exit),
    swing: trade.exitReason === "Opposite entry" ? "confirmed opposite PA/Sweep entry" : trade.exitReason !== "Fresh swing" ? `${trade.exitReason ?? 'SL'} touch` : trade.exitSwing ? `fresh ${trade.exitSwing} swing ${trade.side === "BUY" ? "high" : "low"}` : trade.side === "BUY" ? "fresh swing high (HH / LH)" : "fresh swing low (LL / HL)",
    label: trade.exitReason === "Opposite entry" ? "opposite entry" : trade.exitReason !== "Fresh swing" ? trade.exitReason ?? 'SL' : trade.exitSwing ? `${trade.exitSwing} swing` : "opposite swing",
    exitAt: new Date((trade.exitT ?? trade.entryT) + (trade.exitOnForming ? 0 : ENTRY_STEP_MS)).toISOString(),
    points: ((exit - trade.entry) * (trade.side === "BUY" ? 1 : -1)).toFixed(2),
  };
}

export function combinedEntryEmail(trade: SwingEntryTrade, previous?: SwingEntryTrade) {
  const fmt = (price: number) => price.toFixed(2);
  const previousExit = previous?.exit !== undefined && previous.exitT !== undefined ? {
    side: previous.side, entry: fmt(previous.entry), exit: fmt(previous.exit),
    reason: previous.exitReason ?? "Opposite entry",
    time: new Date(previous.exitT + (previous.exitReason === "Opposite entry" ? ENTRY_STEP_MS : 0)).toISOString(),
    points: ((previous.exit - previous.entry) * (previous.side === "BUY" ? 1 : -1)).toFixed(2),
  } : null;
  return {
    side: trade.side, entry: fmt(trade.entry), sl: fmt(trade.initialSl ?? trade.sl),
    confirmedAt: new Date(trade.entryT + ENTRY_STEP_MS).toISOString(),
    tp: EXIT_RULE_TEXT,
    management: "At +1R, manually close 70% and move the remaining 30% stop to Entry. At +2R lock +1R, at +3R lock +2R, and continue one R behind each attained milestone. Never move SL backward. Costs and slippage still apply.",
    previous: previousExit,
  };
}