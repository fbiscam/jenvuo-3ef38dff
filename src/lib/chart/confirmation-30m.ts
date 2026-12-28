import { classifySwingSweep, type SwingSweep } from "./swing-sweep";
import { classifySwingPriceAction, type SwingPriceAction } from "./swing-price-action";
import { strongSwingKeys, is30mSwingHistory, CLEAN_30M_SWING_DEPTH_ATR, MIN_SWING_DEPTH_ATR, cleanSwingObservedIndex } from "./swing-strength";
import { isHighProbabilityPriceAction, isHighProbabilitySweep } from "./high-probability";
import type { ReactionBar } from "./ea-reaction";

export type ConfirmationAnchor = { t: number; price: number; kind: "high" | "low"; swingT: number; confirmedT: number };

/** Separate, causal 30M evidence. Call with CLOSED bars only; no trade levels. */
export function compute30mConfirmations(closed: ReactionBar[], strict30m = true, displayed?: { t: number; price: number; kind: "high" | "low" }[]) {
  const candidates: { t: number; price: number; kind: "high" | "low"; index: number }[] = [];
  for (let i = 10; i < closed.length; i++) {
    const s = closed[i];
    if (!s) continue;
    const previous = closed.slice(i - 10, i);
    const high = previous.every(b => b.h < s.h);
    const low = previous.every(b => b.l > s.l);
    // Outside candles with both fresh extremes have ambiguous direction.
    if (high === low) continue;
    candidates.push({ t: s.t, price: high ? s.h : s.l, kind: high ? "high" : "low", index: i });
  }
  if (displayed) {
    candidates.length = 0;
    for (const p of displayed) {
      const index = closed.findIndex(b => b.t === p.t);
      if (index >= 10) candidates.push({ ...p, index });
    }
  }
  const clean30m = strict30m && is30mSwingHistory(closed);
  const strong = strongSwingKeys(closed, candidates, clean30m ? CLEAN_30M_SWING_DEPTH_ATR : MIN_SWING_DEPTH_ATR);
  const anchors: ConfirmationAnchor[] = [];
  const priceAction: Record<number, SwingPriceAction> = {};
  const swingSweeps: Record<number, SwingSweep> = {};
  for (const p of candidates) {
    if (!strong.has(`${p.kind}:${p.t}`)) continue;
    const cleanIndex = clean30m ? cleanSwingObservedIndex(closed, p) : null;
    if (clean30m && cleanIndex === null) continue;
    const pa = classifySwingPriceAction(closed, p.index, p.kind, undefined, strict30m, displayed !== undefined);
    const sw = classifySwingSweep(closed, p.index, p.kind, strict30m);
    const paOk = isHighProbabilityPriceAction(pa);
    const swOk = isHighProbabilitySweep(sw) && sw.strong === true;
    if (!paOk && !swOk) continue;
    const r = paOk ? pa.reactionBars : sw.reactionBars;
    const observed = closed[Math.max(p.index + (r ?? 0), cleanIndex ?? 0)];
    if (!observed || !r) continue;
    // Place evidence on the pivot wick, retaining its actual observation time.
    anchors.push({ t: p.t, price: p.price, kind: p.kind, swingT: p.t, confirmedT: observed.t });
    if (paOk) priceAction[p.t] = pa;
    if (swOk) swingSweeps[p.t] = sw;
  }
  return { anchors, priceAction, swingSweeps };
}