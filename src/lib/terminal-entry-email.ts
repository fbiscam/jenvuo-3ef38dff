import type { SwingEntryTrade } from "./chart/swing-entry-history";

export const ENTRY_STEP_MS = 30 * 60_000;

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
  return { side: trade.side, entry: trade.entry.toFixed(2), sl: trade.entry.toFixed(2),
    initialSl: (trade.initialSl ?? trade.sl).toFixed(2), partialClosePercent: 70, remainingPercent: 30,
    exited: trade.exitT !== undefined, exitReason: trade.exitReason ?? null };
}

/** Only newly closed entries since opt-in; never mail a backtest on activation. */
export function entryEmailEligible(trade: SwingEntryTrade, enabled: boolean, enabledAt: string | null, now: number): boolean {
  const closedAt = trade.entryT + ENTRY_STEP_MS;
  const since = enabledAt ? Date.parse(enabledAt) : NaN;
  return enabled && Number.isFinite(since) && closedAt >= since && closedAt <= now && now - closedAt < 2 * ENTRY_STEP_MS;
}

export const EXIT_RULE_TEXT = "Exit immediately when a fresh opposite swing first appears after a proper closed pullback (HH/LH for a BUY, LL/HL for a SELL), unless SL is hit first. No fixed TP price. Estimated TP is a reference, not guaranteed.";

/** Both a fresh-swing exit and a newly confirmed opposite entry end the strategy trade. */
export function exitEmailEligible(trade: SwingEntryTrade, enabled: boolean, enabledAt: string | null, now: number): boolean {
  if ((trade.exitReason !== "Fresh swing" && trade.exitReason !== "Opposite entry") || trade.exitT === undefined) return false;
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
    swing: trade.exitReason === "Opposite entry" ? "confirmed opposite PA/Sweep entry" : trade.exitSwing ? `fresh ${trade.exitSwing} swing ${trade.side === "BUY" ? "high" : "low"}` : trade.side === "BUY" ? "fresh swing high (HH / LH)" : "fresh swing low (LL / HL)",
    label: trade.exitReason === "Opposite entry" ? "opposite entry" : trade.exitSwing ? `${trade.exitSwing} swing` : "opposite swing",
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
    management: "At +1R, manually close 70% and move the remaining 30% stop to Entry. Costs and slippage still apply.",
    previous: previousExit,
  };
}