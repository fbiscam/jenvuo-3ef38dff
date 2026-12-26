import { z } from "zod";
import { MIN_SAMPLES, moveStats, sameReadReactions, type Release } from "./news-impact";
import { NEWS_PAIRS, type NewsPair } from "./pair-news";

export type NewsBias = {
  status: "ready" | "pending" | "unavailable";
  stage: "expectation" | "released";
  at: string;
  pairs: Array<{ pair: NewsPair; direction: "UP" | "DOWN" | "UNCLEAR"; reason: string; samples: number }>;
};

export const BiasAnswer = z.object({ pairs: z.array(z.object({
  pair: z.enum(NEWS_PAIRS), direction: z.enum(["UP", "DOWN", "UNCLEAR"]), reason: z.string().min(1).max(240),
})).max(3) });

/** Only earlier releases may support a read; a scheduled actual is not yet evidence. */
export function newsBiasBasis(event: Release, history: Release[], pairs: NewsPair[], now: number) {
  const released = Date.parse(event.released_at) <= now && event.actual != null;
  const reference = released ? event.forecast ?? (event.event_key === "fomc" ? event.previous : null) : event.previous;
  const current = released ? event.actual : event.forecast;
  const delta = reference != null && current != null ? Math.round((current - reference) * 1e6) / 1e6 : null;
  const earlier = history.filter(r => r.id !== event.id && Date.parse(r.released_at) < Math.min(now, Date.parse(event.released_at)))
    .sort((a, b) => Date.parse(b.released_at) - Date.parse(a.released_at)).slice(0, 24);
  const evidence = pairs.map(pair => {
    const key = pair === "XAUUSD" ? "gold" : pair === "EURUSD" ? "eurusd" : null;
    const rows = key && delta != null && delta !== 0 ? sameReadReactions(earlier, event.event_key, delta, key) : [];
    const stats = moveStats(rows);
    const supported: "UP" | "DOWN" | "UNCLEAR" = stats.n < MIN_SAMPLES ? "UNCLEAR" : stats.upPct >= 60 ? "UP" : stats.downPct >= 60 ? "DOWN" : "UNCLEAR";
    return { pair, supported, stats };
  });
  return { stage: released ? "released" as const : "expectation" as const, event: { ...event, actual: released ? event.actual : null, reactions: undefined }, delta, history: earlier, evidence };
}

export function unclearBias(basis: ReturnType<typeof newsBiasBasis>, status: NewsBias["status"] = "ready"): NewsBias {
  return { status, stage: basis.stage, at: new Date().toISOString(), pairs: basis.evidence.map(e => ({
    pair: e.pair, direction: "UNCLEAR", samples: e.stats.n,
    reason: status === "pending" ? "AI analysis is in progress." : status === "unavailable" ? "AI analysis unavailable; no direction issued."
      : basis.delta == null ? "Current comparison data is missing."
      : basis.delta === 0 ? "The figures are in line; no clear directional edge."
      : e.stats.n < MIN_SAMPLES ? "Not enough measured past reactions for this pair."
      : "Past reactions are mixed; no clear directional edge.",
  })) };
}

/** The model can abstain, never invent a side unsupported by the measured history. */
export function checkedBias(raw: unknown, basis: ReturnType<typeof newsBiasBasis>): NewsBias {
  const answer = BiasAnswer.parse(raw);
  if (answer.pairs.length !== basis.evidence.length || new Set(answer.pairs.map(p => p.pair)).size !== answer.pairs.length || answer.pairs.some(p => !basis.evidence.some(e => e.pair === p.pair))) throw new Error("Invalid pair coverage");
  const fallback = unclearBias(basis);
  return { ...fallback, pairs: basis.evidence.map((e, i) => {
    const p = answer.pairs.find(p => p.pair === e.pair)!;
    if (e.supported === "UNCLEAR" || (p.direction !== "UNCLEAR" && p.direction !== e.supported)) return fallback.pairs[i]!;
    return { ...p, samples: e.stats.n };
  }) };
}

/** Exact feed aliases only; never fuzzy-match unrelated economic releases. */
export const NEWS_TITLE_ALIASES: Record<string, string> = {
  "Non-Farm Employment Change": "Non Farm Payrolls", "Core CPI m/m": "Core Inflation Rate MoM",
  "Federal Funds Rate": "Interest Rate", "Core PCE Price Index m/m": "Core PCE Price Index MoM",
  "PPI m/m": "PPI MoM", "Advance GDP q/q": "GDP Growth Rate QoQ Adv",
};