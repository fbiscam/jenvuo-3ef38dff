import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getNewsBias } from "@/lib/news-bias.functions";
import { AssetLogo } from "@/components/terminal/terminal-assets";

export function NewsBiasRead({ event }: { event: { id: string } | { title: string; date: string; country: string } }) {
  const read = useServerFn(getNewsBias);
  const q = useQuery({ queryKey: ["news-ai-bias", event], queryFn: () => read({ data: event }), staleTime: 60_000, retry: false,
    refetchInterval: q => q.state.data?.status === "pending" ? 5000 : 60_000 });
  if (q.isPending) return <p role="status" className="mt-3 text-[13px] text-muted-foreground">Analyzing news data…</p>;
  if (!q.data || q.isError) return <p className="mt-3 text-[13px] text-muted-foreground">UNCLEAR · News analysis unavailable.</p>;
  return <div className="mt-3 min-w-0 space-y-2" aria-label="AI news direction">
    <p className="text-[12px] text-muted-foreground">{q.data.stage === "released" ? "Actual-data analysis" : "Pre-release expectation · actual not released"} · 15-minute bias</p>
    {q.data.pairs.map(p => <div key={p.pair} className="grid min-w-0 grid-cols-[24px_minmax(0,1fr)] items-start gap-2 rounded-lg border border-border px-3 py-2">
      <span title={p.pair}><AssetLogo asset={p.pair} size={22} /></span>
      <div className="min-w-0"><span className={`text-[14px] font-semibold ${p.direction === "UP" ? "pl-up" : p.direction === "DOWN" ? "pl-down" : "text-muted-foreground"}`}>{p.direction}</span>
        <p className="mt-1 break-words text-[13px] leading-relaxed text-muted-foreground">{p.reason}</p>
        {p.samples > 0 && <p className="mt-1 text-[12px] text-muted-foreground">{p.samples} measured past reactions · not a win probability</p>}
      </div>
    </div>)}
    <p className="text-[12px] text-muted-foreground">Analysis only. News can reverse; not a guaranteed buy/sell signal.</p>
  </div>;
}