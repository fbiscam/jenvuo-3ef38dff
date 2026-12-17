import { alternateSwings, detectMarketStructureEvidence, type StructurePivot, type StructureCandle as Candle } from "@/lib/analysis/market-structure-evidence";

/** Shared High/Low depth for chart labels and causal entry/exit replay. */
export const FRACTAL_RADIUS = 10;
export type LivePivot = {
  t: number;
  price: number;
  kind: "high" | "low";
  label: "H" | "L" | "HH" | "HL" | "LH" | "LL";
  /** True when the swing sits on the still-forming candle. */
  onFormingCandle: boolean;
  /** Candles printed after the swing so far (needs FRACTAL_RADIUS to confirm). */
  barsAfter: number;
  confirmIn: number;
  /** Locked early because the opposite swing already formed after it. */
  confirmedByOpposite?: boolean;
  /** A candle CLOSE beyond this level (above for a low, below for a high) locks the swing early. */
  earlyLevel?: number;
  /** 0–100 likelihood the swing holds until confirmation. */
  confirmChance?: number;
  /** Epoch ms when the last required candle closes. */
  confirmAt?: number;
};

/**
 * Provisional swings in the unconfirmed tail: a candle whose high (low) beats
 * the previous FRACTAL_RADIUS candles and every candle printed after it so far,
 * including the forming one. It updates live as the current candle moves and
 * becomes a confirmed pivot once FRACTAL_RADIUS later candles close.
 */
/** Latest endpoint displays early; ten-fractal history and risk confirmation stay separate. */
export const SHOW_LIVE_SWINGS = true;
/** Instant display has no ATR-distance wait; confirmed structure remains separate. */
export const EARLY_SWING_ATR = 0;

/** An early displayed turn needs a closed pullback, not a single forming wick. */
export const SWING_PULLBACK_BARS = 3;
export const SWING_PULLBACK_ATR = 1;
export function properSwingPullback(closed: Candle[], p: Pick<LivePivot, "t" | "price" | "kind">): boolean {
  const index = closed.findIndex(c => c.t === p.t);
  if (index < 0 || closed.length - 1 - index < SWING_PULLBACK_BARS) return false;
  const history = closed.slice(Math.max(0, index - 13), index + 1);
  const ranges = history.map((c, k) => Math.max(c.h - c.l,
    k ? Math.abs(c.h - history[k - 1]!.c) : 0,
    k ? Math.abs(c.l - history[k - 1]!.c) : 0));
  const atr = ranges.reduce((sum, n) => sum + n, 0) / ranges.length;
  const last = closed.at(-1)!;
  const retreat = p.kind === "high" ? p.price - last.c : last.c - p.price;
  return atr > 0 && retreat >= SWING_PULLBACK_ATR * atr;
}

export function computeLivePivots(
  closed: Candle[],
  forming: Candle | null,
  confirmed: StructurePivot[],
  radius = FRACTAL_RADIUS,
  /** Terminal display: show the newest extreme at once (ZigZag). The bot keeps Candle-1 confirmation. */
  instant = false,
): LivePivot[] {
  const all = forming ? [...closed, forming] : closed;
  const firstUnconfirmed = Math.max(radius, closed.length - radius);
  const out: LivePivot[] = [];
  for (const kind of ["high", "low"] as const) {
    const val = (c: Candle) => (kind === "high" ? c.h : c.l);
    const beats = (a: number, b: number) => (kind === "high" ? a > b : a < b);
    // Pick the most extreme candle in the unconfirmed tail (latest wins ties),
    // so the newest low/high — including the forming candle — always gets its label.
    // Instant ZigZag (user request): the newest extreme shows as soon as it prints,
    // including on the forming candle, with no reversal-candle wait.
    let best = -1;
    const pool = instant ? all : closed;
    for (let i = firstUnconfirmed; i < pool.length; i++) {
      if (best < 0 || !beats(val(pool[best]), val(pool[i]))) best = i;
    }
    if (!instant) {
      // Bot path: 1-candle reversal confirmation on closed candles only.
      if (forming && best >= 0 && beats(val(forming), val(closed[best]))) best = -1;
      const nxt = best >= 0 ? closed[best + 1] : undefined;
      if (!nxt) best = -1;
      else if (kind === "high" ? !(nxt.c < nxt.o && nxt.c < closed[best].c) : !(nxt.c > nxt.o && nxt.c > closed[best].c)) best = -1;
    }
    if (best < 0) continue;
    for (let i = best; i >= 0 && i === best; i--) {
      const v = val(all[i]);
      let ok = true;
      for (let k = Math.max(0, i - radius); k < i && ok; k++) if (beats(val(all[k]), v)) ok = false;
      if (!ok) continue;
      const prev = [...confirmed].reverse().find((p) => p.kind === kind);
      const label: LivePivot["label"] = !prev
        ? kind === "high"
          ? "H"
          : "L"
        : kind === "high"
          ? v > prev.price
            ? "HH"
            : "LH"
          : v < prev.price
            ? "LL"
            : "HL";
      out.push({
        t: all[i].t,
        price: v,
        kind,
        label,
        onFormingCandle: forming != null && i === all.length - 1,
        barsAfter: all.length - 1 - i,
        // Closed candles still needed after this swing before it locks in.
        confirmIn: Math.max(0, radius - Math.max(0, closed.length - 1 - i)),
      });
      break;
    }
  }
  // Early turn (owner request): a new opposite swing often sits inside the
  // previous `radius` candles of the old leg, so the rule above shows nothing
  // until those candles roll away. In instant mode, label the most extreme
  // candle printed AFTER the latest opposite swing as soon as price has moved
  // away from that swing, without an ATR-distance confirmation wait.
  if (instant) {
    const ranges = closed.slice(-14).map((c, k, a) => {
      const pc = k ? a[k - 1]?.c : undefined;
      return Math.max(c.h - c.l, pc === undefined ? 0 : Math.abs(c.h - pc), pc === undefined ? 0 : Math.abs(c.l - pc));
    });
    const earlyAtr = ranges.length ? ranges.reduce((x, y) => x + y, 0) / ranges.length : 0;
    for (const kind of ["high", "low"] as const) {
      if (earlyAtr <= 0) continue;
      const other = kind === "high" ? "low" : "high";
      const anchor = [out.find((p) => p.kind === other), [...confirmed].reverse().find((p) => p.kind === other)]
        .filter((p): p is LivePivot | StructurePivot => p != null)
        .sort((a, b) => b.t - a.t)[0];
      if (!anchor) continue;
      const existing = out.find((p) => p.kind === kind);
      if (existing && existing.t > anchor.t) continue;
      let best = -1;
      for (let i = 0; i < all.length; i++) {
        const c = all[i];
        if (!c || c.t <= anchor.t) continue;
        const bestC = best >= 0 ? all[best] : undefined;
        if (!bestC || (kind === "high" ? c.h >= bestC.h : c.l <= bestC.l)) best = i;
      }
      const pick = best >= 0 ? all[best] : undefined;
      if (!pick) continue;
      const v = kind === "high" ? pick.h : pick.l;
      if ((kind === "high" ? v - anchor.price : anchor.price - v) <= EARLY_SWING_ATR * earlyAtr) continue;
      const prev = [...confirmed].reverse().find((p) => p.kind === kind);
      if (existing) out.splice(out.indexOf(existing), 1);
      out.push({
        t: pick.t, price: v, kind,
        label: !prev ? (kind === "high" ? "H" : "L") : kind === "high" ? (v > prev.price ? "HH" : "LH") : v < prev.price ? "LL" : "HL",
        onFormingCandle: forming != null && best === all.length - 1,
        barsAfter: all.length - 1 - best,
        confirmIn: Math.max(0, radius - Math.max(0, closed.length - 1 - best)),
      });
    }
  }
  // Structural confirmation: once the opposite swing has printed AFTER a live
  // pivot (e.g. high → new low → price moved up), the earlier swing is locked
  // in immediately — no need to wait for the full fractal-depth candles.
  const hi = out.find((p) => p.kind === "high");
  const lo = out.find((p) => p.kind === "low");
  // Heavy confirmation read: early-lock level, hold probability and ETA.
  const step = closed.length > 1 ? closed[closed.length - 1].t - closed[closed.length - 2].t : 0;
  const trs = closed.slice(-14).map((c, k, a) => Math.max(c.h - c.l, k ? Math.abs(c.h - a[k - 1].c) : 0, k ? Math.abs(c.l - a[k - 1].c) : 0));
  const atr = trs.length ? trs.reduce((x, y) => x + y, 0) / trs.length : 0;
  const last = all[all.length - 1];
  for (const p of out) {
    const idx = all.findIndex((c) => c.t === p.t);
    const piv = all[idx];
    const isHigh = p.kind === "high";
    // Early lock: close through the swing candle's opposite extreme (displacement away).
    p.earlyLevel = isHigh ? piv.l : piv.h;
    const lastClosedT = closed.length ? closed[closed.length - 1].t : piv.t;
    p.confirmAt = step > 0 ? lastClosedT + step * (p.confirmIn + (forming ? 1 : 0)) : undefined;
    const dist = atr > 0 ? Math.abs(last.c - p.price) / atr : 0;
    const wick = piv.h - piv.l > 0 ? (isHigh ? piv.h - Math.max(piv.o, piv.c) : Math.min(piv.o, piv.c) - piv.l) / (piv.h - piv.l) : 0;
    const done = (radius - p.confirmIn) / radius;
    const early = isHigh ? last.c < p.earlyLevel : last.c > p.earlyLevel;
    let chance = 25 + done * 35 + Math.min(1, dist / 2) * 25 + wick * 10 + (early ? 10 : 0);
    if (p.onFormingCandle) chance = Math.min(chance, 40);
    p.confirmChance = Math.round(Math.max(5, Math.min(97, chance)));
  }
  // A provisional opposite wick is not a confirmed reversal of the live leg.
  if (!instant && hi && lo && hi.t !== lo.t) {
    const [earlier, later] = hi.t < lo.t ? [hi, lo] : [lo, hi];
    if (later.barsAfter >= 1) {
      earlier.confirmIn = 0;
      earlier.confirmedByOpposite = true;
      earlier.confirmChance = 100;
    }
  }
  return out;
}

function swingLabel(kind: LivePivot["kind"], price: number, previous?: { price: number }): LivePivot["label"] {
  if (!previous) return kind === "high" ? "H" : "L";
  return kind === "high" ? (price > previous.price ? "HH" : "LH") : (price < previous.price ? "LL" : "HL");
}

/** Replace only a genuinely open ZigZag endpoint; an intervening opposite swing starts a new leg. */
export function extendLiveZigzag(confirmed: StructurePivot[], live: LivePivot[]) {
  const last = confirmed.at(-1);
  const extension = last && live.find((p) => p.kind === last.kind && p.t > last.t &&
    (p.kind === "high" ? p.price > last.price : p.price < last.price));
  const separated = !!(last && extension && [...confirmed, ...live].some((p) =>
    p.kind !== last.kind && p.t > last.t && p.t < extension.t));
  const history = last && extension && !separated ? confirmed.slice(0, -1) : confirmed;
  // Every provisional label compares with the previous same-kind point in the
  // visible sequence, including a recovered live High/Low between two candles.
  const ordered = [...history, ...live].sort((a, b) => a.t - b.t);
  return {
    confirmed: history,
    live: [...live].sort((a, b) => a.t - b.t).map((p) => ({
      ...p,
      label: swingLabel(p.kind, p.price, [...ordered].reverse().find((q) => q !== p && q.kind === p.kind && q.t < p.t)),
    })),
  };
}

/**
 * When the newest opposite extreme has already printed, the current tail can
 * contain High → Low → High while computeLivePivots only returns the newest
 * High and Low. Recover the earlier turn from the prefix ending at the first
 * of those candidates, before alternation filtering can discard it.
 */
function recoverIntermediateSwing(closed: Candle[], forming: Candle | null, confirmed: StructurePivot[], candidates: LivePivot[], radius: number) {
  const last = confirmed.at(-1);
  if (!candidates.length) return candidates;
  const startT = last?.t ?? closed[Math.max(0, closed.length - radius * 2)]?.t ?? -Infinity;
  const all = forming ? [...closed, forming] : closed;
  const recovered = [...candidates].sort((a, b) => a.t - b.t);
  // Walk causal prefixes backwards. A latest LH can follow an unconfirmed
  // High -> Low leg entirely inside ten bars; neither turn may be discarded.
  for (let n = 0; n < radius * 2; n++) {
    const first = recovered[0];
    if (!first || first.t <= startT) break;
    const firstIndex = all.findIndex((c) => c.t === first.t);
    if (firstIndex < 0) break;
    const onForming = forming?.t === first.t;
    const prefix = computeLivePivots(onForming ? closed : closed.slice(0, firstIndex + 1), onForming ? forming : null, confirmed, radius, true);
    const intermediate = prefix.find((p) => p.kind !== first.kind && p.t > startT && p.t < first.t);
    if (!intermediate) break;
    const index = all.findIndex((c) => c.t === intermediate.t);
    recovered.unshift({ ...intermediate,
      barsAfter: all.length - 1 - index,
      confirmIn: Math.max(0, radius - Math.max(0, closed.length - 1 - index)),
    });
  }
  return recovered;
}

/** Shared displayed provisional sequence for chart and causal exit replay. */
export function visibleLiveSwings(closed: Candle[], forming: Candle | null, radius = FRACTAL_RADIUS, pivots?: StructurePivot[], showLive = SHOW_LIVE_SWINGS) {
  const confirmed = alternateSwings(pivots ?? detectMarketStructureEvidence(closed, radius).pivots);
  if (!showLive) return { confirmed, live: [] as LivePivot[] };
  const last = confirmed.at(-1);
  const detected = computeLivePivots(closed, forming, confirmed, radius, true);
  const candidates = recoverIntermediateSwing(closed, forming, confirmed, detected, radius);
  const live = candidates
    .filter(p => properSwingPullback(closed, p))
    .filter(p => !confirmed.some(q => q.kind === p.kind && q.t === p.t))
    .filter(p => !last || last.kind !== p.kind || (p.kind === "high" ? p.price > last.price : p.price < last.price) ||
      candidates.some(q => q.kind !== p.kind && q.t > last.t && q.t < p.t));
  return extendLiveZigzag(confirmed, live);
}
