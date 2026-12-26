import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CalendarClock, Newspaper, RefreshCw, Zap } from "lucide-react";
import { getNewsAccess } from "@/lib/news.functions";
import { getNewsImpact, type UpcomingRelease } from "@/lib/news-impact.functions";
import { eventDef, inPreNewsWindow } from "@/lib/news-impact";
import { NewsBiasRead } from "@/components/news/NewsBiasRead";
import { readPageCache, writePageCache } from "@/lib/page-cache";
import { pollWhileVisible } from "@/lib/poll";
import { EconomicCalendar } from "@/components/news/EconomicCalendar";
import { isUpcomingHighImpact } from "@/components/news/upcoming-news";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard/news")({
  head: () => ({
    meta: [
      { title: "News Impact — Jenvu" },
      { name: "description", content: "Economic news with source-backed AI UP, DOWN or UNCLEAR direction for Gold, EUR/USD and Bitcoin." },
      { property: "og:title", content: "News Impact — Jenvu" },
      { property: "og:description", content: "Economic release data and measured past reactions inform one cautious AI direction per pair." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewsImpactPage,
});

type NewsData = Awaited<ReturnType<typeof getNewsImpact>>;
const DOWN = "var(--pl-down)";
const tint = (c: string, pct: number) => `color-mix(in oklab, ${c} ${pct}%, transparent)`;
const CACHE = "news-impact-history-v1";

const fmtVal = (v: number | null, unit?: string | null, scale?: string | null) => (v == null ? "—" : `${v}${scale ?? ""}${unit ?? ""}`);
const fmtTime = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function countdown(ms: number) {
  if (ms <= 0) return "Released";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return d > 0 ? `${d}d ${h}h ${m}m` : `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function NewsImpactPage() {
  const readAccess = useServerFn(getNewsAccess);
  const access = useQuery({ queryKey: ["news-access"], queryFn: () => readAccess(), staleTime: 30_000 });
  const fetchNews = useServerFn(getNewsImpact);
  const qc = useQueryClient();
  const { data, isFetching, isError, refetch } = useQuery({
    enabled: !!access.data?.length,
    queryKey: ["news-impact"],
    queryFn: async () => {
      const r = await fetchNews();
      void writePageCache(CACHE, r);
      return r;
    },
    staleTime: 30_000,
    refetchInterval: (q) => ((q.state.data as NewsData | undefined)?.pending ? 1500 : false),
  });
  useEffect(() => {
    void readPageCache<NewsData>(CACHE).then((c) => {
      if (c && !qc.getQueryData(["news-impact"])) qc.setQueryData(["news-impact"], c, { updatedAt: 0 });
    });
    return pollWhileVisible(() => void refetch(), 60_000);
  }, [qc, refetch]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => pollWhileVisible(() => setNow(Date.now()), 1000), []);

  const nextTracked = (data?.upcoming ?? []).find((u) => u.impact === "High" && u.event_key !== "other" && Date.parse(u.released_at) <= now && Date.parse(u.released_at) >= now - 2 * 3600_000)
    ?? (data?.upcoming ?? []).find((u) => u.event_key !== "other" && isUpcomingHighImpact({ date: u.released_at, impact: u.impact, actual: u.actual }, now));

  if (access.isPending) return <p role="status" className="p-6">Checking News access…</p>;
  if (!access.data?.length) return <div className="revival-news console-card mx-auto max-w-[800px] p-6"><h1 className="text-2xl">News Impact</h1><p className="mt-3">News requires an active Pro, Elite or Ultra plan. Pro includes Gold, Elite Gold + Bitcoin, Ultra all three pairs.</p></div>;

  return (
    <div className="revival-news news-redesign mx-auto w-full max-w-[920px] pb-10 text-foreground">
      <div className="news-page-heading flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[26px] font-normal tracking-tight sm:text-[30px]">News Impact</h1>
        </div>
        <Button type="button" variant="ghost" onClick={() => void refetch()} aria-label="Refresh news data" className="console-pill self-start sm:self-auto">
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">Source-backed AI direction for each pair · UP, DOWN or UNCLEAR.</p>

      {data?.feedError && (
        <div className="console-card mt-4 px-4 py-3 text-[14px] text-muted-foreground">The news feed did not answer this time; showing the last saved results.</div>
      )}

      {isError && !data ? <p role="status" className="console-card mt-6 p-5 text-[14px] text-muted-foreground">News impact history unavailable right now. Please refresh shortly.</p> : <Hero next={nextTracked ?? null} now={now} loading={!data} />}
      <EconomicCalendar now={now} />
    </div>
  );
}

function Hero({ next, now, loading }: { next: UpcomingRelease | null; now: number; loading: boolean }) {
  if (loading) return <section className="console-card mt-6 min-h-[120px] p-5 text-[14px] text-muted-foreground">Loading the next release…</section>;
  if (!next) {
    return (
      <section className="console-card mt-6 flex items-center gap-3 p-5 text-[14px] text-muted-foreground">
        <CalendarClock className="h-5 w-5" /> No tracked US high-impact release in the next 8 days.
      </section>
    );
  }
  const def = eventDef(next.event_key);
  if (!def) return null;
  const t = Date.parse(next.released_at);
  const preWindow = inPreNewsWindow(t, now);
  return (
    <section className="news-next-release console-card mt-6 p-5 sm:p-6">
      {preWindow && (
        <div
          className="pl-down mb-5 flex items-center gap-2 border border-border px-4 py-3 text-[14px] font-medium"
          style={{ borderColor: tint(DOWN, 40), background: tint(DOWN, 7) }}
          role="status"
        >
          <Zap className="h-4 w-4 shrink-0" /> Pre-news window: {def.short} in {Math.max(1, Math.ceil((t - now) / 60_000))}m · expectation read is live
        </div>
      )}
      <div className="news-release-heading">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[15px] uppercase tracking-wider text-muted-foreground"><Newspaper className="h-4 w-4" /> High-impact USD news</div>
          <div className="mt-2 text-[20px] font-medium sm:text-[22px]">{def.label}</div>
          <div className="mt-1 text-[14px] text-muted-foreground">{fmtTime(next.released_at)}</div>
        </div>
        <div className="news-countdown text-right">
          <div className="text-[15px] text-muted-foreground">{t <= now ? "Released" : "Starts in"}</div>
          <div className="mt-1 font-mono text-[22px] tabular-nums sm:text-[24px]">{countdown(t - now)}</div>
        </div>
      </div>
      <div className="news-release-stats mt-5 grid gap-3 text-[14px] tabular-nums sm:grid-cols-3">
        <span><span className="text-muted-foreground">Forecast </span><b className="font-medium">{fmtVal(next.forecast, next.unit, next.scale)}</b></span>
        <span><span className="text-muted-foreground">Previous </span><b className="font-medium">{fmtVal(next.previous, next.unit, next.scale)}</b></span>
        <span><span className="text-muted-foreground">Actual </span><b className="font-medium">{t <= now ? fmtVal(next.actual, next.unit, next.scale) : "Not released"}</b></span>
      </div>

      <NewsBiasRead event={{ id: next.id }} />
    </section>
  );
}
