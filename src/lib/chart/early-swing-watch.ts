import { compute30mConfirmations } from "./confirmation-30m";
import { FRACTAL_RADIUS } from "./live-swings";
import type { ReactionBar } from "./ea-reaction";

export type SwingWatch = { t: number; price: number; kind: "high" | "low"; pa: boolean; sweep: boolean };

/** Evidence is closed; only the pending pivot is provisional. Never an entry/exit input. */
export function computeEarlySwingWatches(closed: ReactionBar[], forming: ReactionBar | null, strict30m = true): SwingWatch[] {
  const evidence = compute30mConfirmations(closed, strict30m);
  const watches: SwingWatch[] = [];
  for (const a of evidence.anchors) {
    const i = closed.findIndex(b => b.t === a.t);
    if (i < 0 || closed.length - i - 1 >= FRACTAL_RADIUS) continue;
    const tail = closed.slice(i + 1);
    if (forming) tail.push(forming);
    // A retaken candidate disappears; confirmed High/Low labels remain separate.
    if (tail.some(b => a.kind === "high" ? b.h >= a.price : b.l <= a.price)) continue;
    watches.push({ t: a.t, price: a.price, kind: a.kind,
      pa: evidence.priceAction[a.t] !== undefined, sweep: evidence.swingSweeps[a.t] !== undefined });
  }
  return watches;
}