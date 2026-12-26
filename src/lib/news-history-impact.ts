import { NEWS_TITLE_ALIASES } from "./news-bias";

export function impactHistoryTitle(title: string): string {
  return NEWS_TITLE_ALIASES[title] ?? title;
}

/** The stored release series is US-only; never borrow it for another country. */
export function historicalImpact(event: { title: string; country: string; date: string }, firstMovement: ReadonlyMap<string, number>, now: number): "High" | "Low" {
  const previous = event.country.toUpperCase() === "USD" ? firstMovement.get(impactHistoryTitle(event.title)) : undefined;
  return previous !== undefined && previous < Math.min(now, Date.parse(event.date)) ? "High" : "Low";
}

/** Numeric movement, not base price or a merely present/zero reaction. */
export const MOVEMENT_FILTER = ["gold", "eurusd", "gbpjpy", "dxy"].flatMap(pair =>
  (pair === "gold" || pair === "eurusd" ? ["t5", "t15", "t60", "hi", "lo"] : ["h1"])
    .map(field => `and(reactions->${pair}->>${field}.not.is.null,reactions->${pair}->${field}.neq.0)`),
).join(",");