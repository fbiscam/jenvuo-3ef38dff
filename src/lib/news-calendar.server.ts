export type FFEvent = { title: string; country: string; date: string; impact: string; forecast?: string; previous?: string };
const FF_URL = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
const CACHE_MS = 10 * 60_000;
// Existing weekly calendar cache, bounded to one calendar; never cache bot control state.
let cache: { at: number; raw: FFEvent[] } | null = null;
let pending: Promise<FFEvent[]> | null = null;
let failedUntil = 0;
export async function loadCalendar(freshOnly = false): Promise<FFEvent[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.raw;
  if (Date.now() < failedUntil) {
    if (!freshOnly && cache) return cache.raw;
    throw new Error("Calendar temporarily unavailable");
  }
  if (!pending) pending = (async () => {
    try {
      const res = await fetch(FF_URL, { headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" }, signal: AbortSignal.timeout(8_000) });
      if (!res.ok) throw new Error("Calendar unavailable");
      const raw = await res.json() as FFEvent[];
      if (!Array.isArray(raw) || raw.length > 2000 || !raw.every(e => typeof e.date === "string" && typeof e.country === "string" && typeof e.impact === "string")) throw new Error("Calendar shape");
      cache = { at: Date.now(), raw };
      return raw;
    } catch (e) { failedUntil = Date.now() + 20_000; throw e; }
    finally { pending = null; }
  })();
  try { return await pending; } catch(e) { if (!freshOnly && cache) return cache.raw; throw e; }
}