import { impactLevel } from "./pair-news";
import { historicalImpact, impactHistoryTitle, MOVEMENT_FILTER } from "./news-history-impact";
import { loadCalendar, type FFEvent } from "./news-calendar.server";

/** Caller checks News entitlement first. Only a bounded page of dates is held. */
export async function loadImpactCalendar(): Promise<FFEvent[]> {
  const raw = (await loadCalendar()).filter(e => impactLevel(e.impact) && Number.isFinite(Date.parse(e.date)));
  return correctNewsImpact(raw);
}

export async function correctNewsImpact<T extends { title: string; country: string; date: string }>(raw: T[]): Promise<(T & { impact: "High" | "Low" })[]> {
  const titles = [...new Set(raw.filter(e => e.country.toUpperCase() === "USD").map(e => impactHistoryTitle(e.title)))];
  const firstMovement = new Map<string, number>();
  const now = Date.now();
  if (titles.length) {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    let offset = 0;
    while (firstMovement.size < titles.length) {
      const { data: rows, error } = await db.from("news_releases").select("id,title,released_at")
        .in("title", titles).lt("released_at", new Date(now).toISOString()).or(MOVEMENT_FILTER)
        .order("released_at", { ascending: true }).order("id", { ascending: true }).range(offset, offset + 199);
      if (error) throw new Error("News impact history unavailable.");
      if (!rows?.length) break;
      for (const row of rows) if (!firstMovement.has(row.title)) firstMovement.set(row.title, Date.parse(row.released_at));
      offset += rows.length;
    }
  }
  return raw.map(e => ({ ...e, impact: historicalImpact(e, firstMovement, now) }));
}