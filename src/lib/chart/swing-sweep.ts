/** Terminal fresh-swing sweep uses EA v8.02 Candle 1 / Candle 2 confirmation. */
import { evaluateEaReaction, EA_REACTION_BARS, type ReactionBar } from "./ea-reaction";
export type SwingSweepStatus = "confirmed" | "late" | "failed" | "none" | "pending";
export type SwingSweep = { status: SwingSweepStatus; level: number | null; text: string; strong?: boolean; held?: boolean; reactionBars?: 0 | 1 | 2 };
export const SWEEP_LOOKBACK = 10;
export const SWEEP_MOVE_BARS = EA_REACTION_BARS;
export const SWEEP_LATE_BARS = EA_REACTION_BARS;
export const SWEEP_WICK_BODY_RATIO = 1.5;
export const SWEEP_MIN_DEPTH = 0.1;
export const SWEEP_MIN_CONFIRM_BODY = 0.3;
export const SWEEP_MIN_CLEAR = 0.1;
export function classifySwingSweep(closed: ReactionBar[], i: number, kind: "high" | "low", strict30m = false): SwingSweep {
  const e = evaluateEaReaction(closed, i, kind, strict30m);
  if (e.sweep > 0) return { status: "confirmed", level: e.level, text: e.sweep === 2 ? "Sweep ✓ strong" : "Sweep ✓ confirmed", strong: e.sweep === 2, held: true, reactionBars: e.reaction };
  const status = e.expired ? "none" : "pending";
  return { status, level: e.level, text: status === "pending" ? "Sweep – waiting move" : "No sweep", held: false, reactionBars: 0 };
}
