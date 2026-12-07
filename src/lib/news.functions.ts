import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createServerFn } from "@tanstack/react-start";

import type { NewsEvent } from "./news-split";
export type { NewsEvent } from "./news-split";

import type { FFEvent } from "./news-calendar.server";

/** Gold moves on every USD release plus any high-impact event worldwide. */
function movesGold(e: FFEvent): boolean {
  const impact = (e.impact || "").toLowerCase();
  if (e.country === "USD" || e.country === "XAU") return impact === "high" || impact === "medium";
  return impact === "high" && (e.country === "CNY" || e.country === "EUR");
}

async function loadCalendar(): Promise<FFEvent[]> {
  const { loadCalendar: load } = await import("./news-calendar.server");
  return load();
}

import { MAX_NEWS, splitNews } from "./news-split";
export { MAX_NEWS, PREVIOUS_NEWS } from "./news-split";

function toNewsEvents(raw: FFEvent[], now: number): NewsEvent[] {
  return raw
    .filter(movesGold)
    .map((e) => {
      const t = new Date(e.date).getTime();
      const impact = /high/i.test(e.impact) ? "High" : /medium/i.test(e.impact) ? "Medium" : "Low";
      return {
        title: e.title,
        country: e.country,
        date: new Date(t).toISOString(),
        impact: impact as NewsEvent["impact"],
        forecast: e.forecast || undefined,
        previous: e.previous || undefined,
        minutesUntil: Math.round((t - now) / 60000),
      };
    })
    .filter((e) => Number.isFinite(new Date(e.date).getTime()))
    .sort((a, b) => +new Date(a.date) - +new Date(b.date));
}

export const getGoldNews = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(
  async ({ context }): Promise<NewsEvent[]> => {
    const pairs = await (await import("./news-access.server")).readNewsPairs(context);
    if (!pairs.includes("XAUUSD")) throw new Error("News requires an active paid plan.");
    // Throwing (instead of returning []) lets the terminal say the feed is
    // unavailable rather than wrongly claiming there is no news.
    const raw = await loadCalendar();
    const now = Date.now();
    const horizon = now + 1000 * 60 * 60 * 24 * 8;
    return toNewsEvents(raw, now)
      .filter((e) => {
        const t = new Date(e.date).getTime();
        return t >= now - 1000 * 60 * 60 && t <= horizon;
      })
      .slice(0, MAX_NEWS);
  },
);

/** Upcoming events plus the last released ones from this week's calendar. */
export const getGoldNewsBoard = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(
  async ({ context }): Promise<{ upcoming: NewsEvent[]; previous: NewsEvent[] }> => {
    const pairs = await (await import("./news-access.server")).readNewsPairs(context);
    if (!pairs.includes("XAUUSD")) throw new Error("News requires an active paid plan.");
    const raw = await loadCalendar();
    const now = Date.now();
    return splitNews(toNewsEvents(raw, now), now);
  },
);

/** Every High/Medium/Low event this week that can move Gold, EUR/USD or BTC. */
export const getPairNewsWeek = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const allowedPairs = await (await import("./news-access.server")).readNewsPairs(context);
  if (!allowedPairs.length) return [];
  const { impactLevel, pairsFor } = await import("./pair-news");
  const raw = await loadCalendar();
  return raw
    .map((e) => {
      const impact = impactLevel(e.impact || "");
      const t = new Date(e.date).getTime();
      if (!impact || !Number.isFinite(t)) return null;
      const pairs = pairsFor(e.country, impact).filter(p => allowedPairs.includes(p));
      if (!pairs.length) return null;
      return { title: e.title, country: e.country, date: new Date(t).toISOString(), impact, forecast: e.forecast || null, previous: e.previous || null, pairs };
    })
    .filter((e): e is NonNullable<typeof e> => e !== null)
    .sort((a, b) => +new Date(a.date) - +new Date(b.date));
});

export const getNewsAccess = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => (await import("./news-access.server")).readNewsPairs(context));
