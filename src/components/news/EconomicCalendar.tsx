import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, Loader2, RefreshCw } from "lucide-react";
import { getPairNewsWeek, getNewsAccess } from "@/lib/news.functions";
import { NEWS_PAIRS, type NewsPair } from "@/lib/pair-news";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AssetLogo } from "@/components/terminal/terminal-assets";
import { NewsSection } from "./NewsSection";
import { isVisibleNewsEvent } from "./upcoming-news";
import { NewsBiasRead } from "./NewsBiasRead";

const PAIR_LABEL: Record<NewsPair, string> = { XAUUSD: "XAU/USD", EURUSD: "EUR/USD", BTCUSD: "BTC/USD" };

function Chip({ on, onClick, children, disabled = false, label }: { on: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean; label?: string }) {
  return (
    <Button type="button" variant="ghost" size="sm" aria-label={label} title={label} aria-pressed={on} disabled={disabled} onClick={onClick} className={cn("console-pill h-8 shrink-0 rounded-full border border-border px-3 text-[14px]", on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
      {children}
    </Button>
  );
}

export function EconomicCalendar({ now }: { now: number }) {
  const readAccess = useServerFn(getNewsAccess);
  const access = useQuery({ queryKey: ["news-access"], queryFn: () => readAccess(), staleTime: 30_000 });
  const fetchWeek = useServerFn(getPairNewsWeek);
  const q = useQuery({ queryKey: ["pair-news-week"], queryFn: () => fetchWeek(), staleTime: 5 * 60_000, refetchInterval: 10 * 60_000, retry: 2 });
  const [pair, setPair] = useState<"All" | NewsPair>("All");
  const rows = (q.data ?? []).filter((e) => isVisibleNewsEvent(e, now) && (pair === "All" || e.pairs.includes(pair)));
  const days = new Map<string, typeof rows>();
  for (const e of rows) {
    const k = new Date(e.date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
    days.set(k, [...(days.get(k) ?? []), e]);
  }
  return (
    <NewsSection icon={CalendarDays} title="Economic Calendar" sub="High impact from recorded past movement · AI direction · Local time." id="economic-calendar-heading"
      action={<Button variant="ghost" size="icon-sm" className="console-pill shrink-0" aria-label="Refresh calendar" title="Refresh calendar" onClick={() => void q.refetch()}><RefreshCw className={cn("h-4 w-4", q.isFetching && "animate-spin")} /></Button>}>
      {!access.isPending && !access.data?.length && <p role="status" className="px-5 py-3 text-[16px] text-muted-foreground">News requires an active Pro, Elite or Ultra plan.</p>}
      <div className="news-pair-filters flex gap-2 overflow-x-auto border-b border-border px-5 py-4 [scrollbar-width:none]">
        <Chip on={pair === "All"} onClick={() => setPair("All")}>All pairs</Chip>
        {NEWS_PAIRS.map((p) => <Chip key={p} label={PAIR_LABEL[p]} disabled={!access.data?.includes(p)} on={pair === p} onClick={() => setPair(p)}><AssetLogo asset={p} size={22} /></Chip>)}
      </div>
      {q.isPending ? (
        <p className="flex min-h-[180px] items-center justify-center gap-2 p-5 text-[16px] text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading calendar…</p>
      ) : q.isError ? (
        <p className="p-5 text-[16px] text-muted-foreground">Calendar unavailable right now. Please try again shortly.</p>
      ) : rows.length === 0 ? (
        <p className="p-5 text-[16px] text-muted-foreground">No upcoming high-impact news this week.</p>
      ) : (
        [...days.entries()].map(([day, list]) => (
          <div key={day} className="news-calendar-day grid gap-4 border-b border-border p-4 last:border-b-0 sm:grid-cols-[135px_minmax(0,1fr)] sm:p-5">
            <h3 className="news-date-label text-[15px] font-medium text-muted-foreground">{day}</h3>
            <ul className="space-y-2">
              {list.map((e) => {
                return (
                  <li key={e.date + e.country + e.title} className="news-calendar-event grid-cols-1! sm:grid-cols-[60px_minmax(0,1fr)_auto]!">
                    <span className="w-[66px] shrink-0 pt-0.5 text-[14px] tabular-nums text-muted-foreground">{new Date(e.date).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
                    <span className="news-event-copy min-w-0">
                      <span className="block text-[16px] leading-snug">{e.country} · {e.title}</span>
                      <span className="news-event-details mt-2 block text-[13px] leading-relaxed text-muted-foreground">
                        <span className="news-impact-badge"><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-destructive" />{e.impact} impact</span>{e.forecast ? ` · Forecast ${e.forecast}` : ""}{e.previous ? ` · Previous ${e.previous}` : ""}
                      </span>
                      <NewsBiasRead event={{ title: e.title, date: e.date, country: e.country }} />
                    </span>
                    <span className="news-event-assets col-start-1! flex shrink-0 flex-wrap justify-end gap-1 sm:col-start-3!">
                      {e.pairs.map((p) => <span key={p} title={PAIR_LABEL[p]} className="inline-flex items-center justify-center"><AssetLogo asset={p} size={22} /></span>)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </NewsSection>
  );
}
