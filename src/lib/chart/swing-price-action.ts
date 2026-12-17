/** Terminal swing price action uses the EA v8.02 two-closed-candle predicates. */
import { evaluateEaReaction, EA_REACTION_BARS, type ReactionBar } from "./ea-reaction";
export type SwingPattern = "pin" | "engulfing" | "displacement" | "indecision" | "none" | "pending";
export type SwingControl = "buyers" | "sellers" | "balanced";
export type SwingPriceAction = {
  pattern: SwingPattern; reacted: boolean; control: SwingControl; text: string;
  held?: boolean; settled?: boolean; reversalShare?: number | null;
  reactionBars?: 0 | 1 | 2;
};
export const PA_REACTION_BARS = EA_REACTION_BARS;
export function classifySwingPriceAction(closed: ReactionBar[], i: number, kind: "high" | "low", _buyerPct?: number | null, strict30m = false, displayedSwing = false): SwingPriceAction {
  // EA control is an OHLC close-location proxy, independent of chart pressure/volume.
  const e = evaluateEaReaction(closed, i, kind, strict30m, displayedSwing);
  const control: SwingControl = e.buyers >= 55 ? "buyers" : e.buyers <= 45 ? "sellers" : "balanced";
  const reacted = e.pa !== "none";
  const pattern: SwingPattern = reacted ? e.pa : e.expired ? "none" : "pending";
  const labels = { pin: "Pin rejection", engulfing: "Engulfing", displacement: "Strong reversal", none: "No price action", pending: "Waiting for close", indecision: "Indecision" };
  const who = control === "buyers" ? "Buyers" : control === "sellers" ? "Sellers" : "Balanced";
  return { pattern, reacted, control, text: `${reacted ? "✓ " : ""}${labels[pattern]} · ${who}`,
    held: reacted, settled: e.expired, reversalShare: kind === "high" ? 100 - e.buyers : e.buyers, reactionBars: e.reaction };
}
