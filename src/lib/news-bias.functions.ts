import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { eventKeyForTitle, parseNum, type Release } from "./news-impact";
import { NEWS_TITLE_ALIASES, newsBiasBasis, unclearBias, type NewsBias } from "./news-bias";
import { pairsFor } from "./pair-news";

const Input = z.union([
  z.object({ id: z.string().min(1).max(120) }),
  z.object({ title: z.string().min(1).max(200), date: z.string().datetime({ offset: true }), country: z.string().max(5) }),
]);

export const getNewsBias = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => Input.parse(data))
  .handler(async ({ data, context }): Promise<NewsBias> => {
    const allowed = await (await import("./news-access.server")).readNewsPairs(context);
    if (!allowed.length) throw new Error("News requires an active paid plan.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const now = Date.now();
    let event: Release, country = "USD";
    if ("id" in data) {
      const { data: row, error } = await db.from("news_releases").select("id,event_key,title,released_at,actual,forecast,previous,unit,scale").eq("id", data.id).maybeSingle();
      if (error || !row || Math.abs(Date.parse(row.released_at) - now) > 8 * 86400000) throw new Error("News release unavailable.");
      event = row;
    } else {
      const raw = await (await import("./news-history-impact.server")).loadImpactCalendar();
      const match = raw.find(e => e.title === data.title && e.country === data.country && Date.parse(e.date) === Date.parse(data.date) && /high/i.test(e.impact));
      if (!match || Math.abs(Date.parse(match.date) - now) > 8 * 86400000) throw new Error("News release unavailable.");
      country = match.country;
      const title = NEWS_TITLE_ALIASES[match.title] ?? match.title;
      const { data: stored, error } = await db.from("news_releases").select("id,event_key,title,released_at,actual,forecast,previous,unit,scale").eq("title", title).eq("released_at", new Date(match.date).toISOString()).maybeSingle();
      if (error) throw new Error("News data unavailable.");
      event = stored ?? { id: `${match.country}:${title}:${match.date}`, event_key: eventKeyForTitle(title), released_at: match.date, actual: null, forecast: parseNum(match.forecast), previous: parseNum(match.previous) };
    }
    const pairList = pairsFor(country, "High").filter(p => allowed.includes(p));
    // Only the same tracked event is used; unknown events cannot borrow unrelated history.
    const { data: rows, error } = await db.from("news_releases").select("id,event_key,released_at,actual,forecast,previous,reactions")
      .eq("event_key", event.event_key).neq("event_key", "other").lt("released_at", new Date(Math.min(now, Date.parse(event.released_at))).toISOString())
      .order("released_at", { ascending: false }).order("id", { ascending: false }).limit(24);
    if (error) throw new Error("News history unavailable.");
    const basis = newsBiasBasis(event, (rows ?? []) as unknown as Release[], pairList, now);
    if (basis.evidence.every(e => e.supported === "UNCLEAR")) return unclearBias(basis);
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify({ version: 1, basis })));
    const fingerprint = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
    const { data: cached, error: cacheError } = await db.from("news_ai_bias").select("status,result,created_at").eq("fingerprint", fingerprint).maybeSingle();
    if (cacheError) throw new Error("News analysis unavailable.");
    if (cached) return cached.status === "complete" ? cached.result as unknown as NewsBias : unclearBias(basis, cached.status === "running" && now - Date.parse(cached.created_at) < 10 * 60_000 ? "pending" : "unavailable");
    const { error: claimError } = await db.from("news_ai_bias").insert({ fingerprint, status: "running" });
    if (claimError) {
      if (claimError.code === "23505") return unclearBias(basis, "pending");
      throw new Error("News analysis unavailable.");
    }
    try {
      const result = await (await import("./news-bias.server")).generateNewsBias(basis);
      const { error: saveError } = await db.from("news_ai_bias").update({ status: result.status === "ready" ? "complete" : "failed", result }).eq("fingerprint", fingerprint);
      if (saveError) throw new Error("Analysis could not be saved.");
      return result;
    } catch (e) {
      console.error("[news-bias] analysis failed", e instanceof Error ? e.name : "unknown");
      await db.from("news_ai_bias").update({ status: "failed" }).eq("fingerprint", fingerprint);
      return unclearBias(basis, "unavailable");
    }
  });