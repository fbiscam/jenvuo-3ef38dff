import type { StructureCandle as Candle } from "../analysis/market-structure-evidence";
import { FRACTAL_RADIUS, visibleLiveSwings, type LivePivot } from "./live-swings";

/** Display history only. Never feed retained labels back into trade replay.
 * Replay the existing filtered sequence, not every local PA candidate. A turn
 * locks after an opposite displayed turn or ten right closes. Only its current
 * open endpoint can extend. This also reconstructs real history after reload. */
export function swingDisplayHistory(closed: Candle[], forming: Candle | null, strict: boolean, radius = FRACTAL_RADIUS) {
  const locked = new Map<string, LivePivot>();
  const evidence: ReturnType<typeof visibleLiveSwings>["evidence"] = { anchors: [], priceAction: {}, swingSweeps: {} };
  let previous: LivePivot[] = [];
  for (let end = 10; end <= closed.length; end++) {
    const prefix = closed.slice(0, end);
    const seen = visibleLiveSwings(prefix, null, radius, undefined, true, strict);
    const sequence = [...seen.confirmed.map(p => ({ ...p, onFormingCandle: false, barsAfter: end - 1 - p.index, confirmIn: 0 })), ...seen.live];
    // The preceding endpoint is final only when the *filtered* next leg shows.
    const final = [...sequence.filter(p => p.confirmIn === 0), ...previous.filter(p =>
      sequence.some(q => q.kind !== p.kind && q.t > p.t))];
    for (const p of final) {
      const key = `${p.kind}:${p.t}`;
      if (!locked.has(key)) locked.set(key, { ...p, confirmIn: 0, onFormingCandle: false });
    }
    for (const a of seen.evidence.anchors) {
      if (!sequence.some(p => p.t === a.t && p.kind === a.kind)) continue;
      if (!evidence.anchors.some(q => q.t === a.t && q.kind === a.kind)) evidence.anchors.push({ ...a });
      const pa = seen.evidence.priceAction[a.t], sw = seen.evidence.swingSweeps[a.t];
      if (pa && !evidence.priceAction[a.t]) evidence.priceAction[a.t] = pa;
      if (sw && !evidence.swingSweeps[a.t]) evidence.swingSweeps[a.t] = sw;
    }
    previous = seen.live;
  }
  const current = visibleLiveSwings(closed, forming, radius, undefined, true, strict);
  const currentLive = current.live.filter(p => !locked.has(`${p.kind}:${p.t}`)).map(p => ({ ...p }));
  const newest = currentLive.at(-1);
  if (newest) {
    const all = forming ? [...closed, forming] : closed;
    for (const c of all) {
      if (c.t <= newest.t) continue;
      const price = newest.kind === "high" ? c.h : c.l;
      if (newest.kind === "high" ? price <= newest.price : price >= newest.price) continue;
      newest.t = c.t;
      newest.price = price;
      newest.onFormingCandle = c === forming;
      newest.barsAfter = all.length - 1 - all.indexOf(c);
      newest.confirmIn = Math.max(0, radius - Math.max(0, closed.length - 1 - closed.indexOf(c)));
    }
  }
  const pivots = [...locked.values()].sort((a, b) => a.t - b.t);
  const visible = [...pivots, ...currentLive];
  evidence.anchors = evidence.anchors.filter(a => visible.some(p => p.t === a.t && p.kind === a.kind));
  return { pivots, live: currentLive, evidence };
}