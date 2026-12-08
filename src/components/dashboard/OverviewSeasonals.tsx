import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { AssetLogo, parseChartAsset } from "@/components/terminal/terminal-assets";
import { getGoldSeasonals } from "@/lib/terminal-overview.functions";
import { cn } from "@/lib/utils";

const MONTH_DAY = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const SEASON_STROKE = ["text-foreground", "text-season-1", "text-season-3"];
const SEASON_DOT = ["bg-foreground", "bg-season-1", "bg-season-3"];

/** Independent overview market selection; shares the Terminal's historical series cache. */
export function OverviewSeasonals() {
  const search = useSearch({ from: "/_authenticated/dashboard" });
  const navigate = useNavigate({ from: "/dashboard" });
  const asset = parseChartAsset(search.seasonalAsset);
  const fetchSeasonals = useServerFn(getGoldSeasonals);
  const seasonals = useQuery({
    queryKey: ["terminal-seasonals", asset],
    queryFn: () => fetchSeasonals({ data: { asset } }),
    staleTime: 30 * 60_000,
  });
  const series = (seasonals.data?.series ?? []).slice(-3).reverse();
  const W = 300;
  const H = 120;
  const all = series.flatMap(s => s.points.map(p => p[1]));
  const low = Math.min(0, ...all);
  const high = Math.max(0, ...all);
  const pad = (high - low) * 0.08 || 1;
  const min = low - pad;
  const max = high + pad;
  const geo = { x: (d: number) => (d / 365) * W, y: (v: number) => H - ((v - min) / (max - min)) * H };

  return <section aria-label="Market Seasonals" className="console-card overview-seasonals flex min-h-[184px] min-w-0 flex-col p-6">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[16px] font-medium text-foreground">Seasonals</h2>
      <div className="flex items-center gap-2" role="group" aria-label="Seasonal market">
        {(["XAUUSD", "EURUSD", "BTCUSD"] as const).map(market => <button
          key={market} type="button" aria-label={`${market} seasonals`} aria-pressed={asset === market}
          onClick={() => { void navigate({ to: "/dashboard", search: prev => ({ ...prev, seasonalAsset: market }), replace: true, resetScroll: false }); }}
          className={cn("flex h-10 w-10 items-center justify-center rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current", asset === market ? "border-current" : "border-transparent")}
        ><AssetLogo asset={market} size={28} /></button>)}
      </div>
    </div>
    {!series.length ? <p role="status" className="py-6 text-[13px] text-muted-foreground">{seasonals.data?.error ?? (seasonals.isError ? "Seasonal history is unavailable right now." : "Loading seasonal history…")}</p> : <>
              <div className="mt-3 flex gap-3 text-[11px] text-muted-foreground">
                {series.map((s, i) => (
                  <span key={s.year} className="flex items-center gap-1">
                    <span className={cn("h-2 w-2 rounded-full", SEASON_DOT[i])} />
                    {s.year}
                  </span>
                ))}
              </div>
              <div className="relative mt-2 h-[180px]">
                <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={`${asset} seasonal performance`}>
                  <line x1="0" x2={W} y1={geo.y(0)} y2={geo.y(0)} strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" className="stroke-border" />
                  {[...series].reverse().map((s) => {
                    const i = series.indexOf(s);
                    const d = s.points.map((p, j) => `${j ? "L" : "M"}${geo.x(p[0]).toFixed(1)},${geo.y(p[1]).toFixed(1)}`).join("");
                    return (
                      <path key={s.year} d={d} fill="none" stroke="currentColor" strokeWidth={i === 0 ? 2 : 1.2} vectorEffect="non-scaling-stroke" className={SEASON_STROKE[i]} />
                    );
                  })}
                </svg>
              </div>
              <div className="relative mt-1 h-4 text-[10px] text-muted-foreground">
                {[0, 4, 8].map((m) => (
                  <span key={m} className="absolute" style={{ left: `${(MONTH_DAY[m]! / 365) * 100}%` }}>
                    {["Jan", "May", "Sep"][m / 4]}
                  </span>
                ))}
              </div>
              <p className="mt-1 text-[13px] text-muted-foreground">Past yearly patterns only, not a forecast.</p>
    </>}
  </section>;
}
