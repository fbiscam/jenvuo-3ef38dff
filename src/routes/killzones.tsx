import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUpRight, Clock3, Globe2, MapPin } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { MarketLogo } from "@/components/killzones/MarketLogo";
import { SessionActivity } from "@/components/killzones/SessionActivity";
import { KILLZONE_MARKETS, activityState, formatHour, windowInstant } from "@/lib/killzones";
import { z } from "zod";

export const Route = createFileRoute("/killzones")({
  validateSearch: z.object({ market: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Live Killzones & Market Sessions — Jenvu" },
    { name: "description", content: "Live activity windows for Gold, EUR/USD, Bitcoin, Nifty 50, GBP/USD and Nasdaq, with UTC and local clocks." },
    { property: "og:title", content: "Live Killzones & Market Sessions — Jenvu" },
    { property: "og:description", content: "Six markets. One clear view of trading activity windows, UTC and your local time." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://jenvu.com/killzones" }] }),
  component: KillzonesPage,
});
function KillzonesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const selected = KILLZONE_MARKETS.find(m => m.key === search.market) ?? KILLZONE_MARKETS[0]!;
  const [now, setNow] = useState<Date | null>(null);
  const [tz, setTz] = useState("UTC");
  useEffect(() => { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const state = now ? activityState(selected, now) : null;
  const clock = (zone: string) => now?.toLocaleTimeString("en-GB", { timeZone: zone, hour12: false }) ?? "--:--:--";
  const localWindow = (hour: number, zone: string) => now ? windowInstant(hour, selected, now).toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }) : "--:--";
  return <div style={{ overflowAnchor: "none" }} className="public-cloudflare min-h-dvh bg-background text-foreground"><SiteHeader /><main className="jenvu-home-content mx-auto max-w-[1200px] px-5 pb-16 sm:px-8">
    <section className="flex flex-col justify-between gap-6 pb-8 pt-12 md:flex-row md:items-end md:pt-16">
      <div><span className="inline-flex items-center gap-2 rounded-full bg-gc-surface px-3 py-1.5 text-xs"><Clock3 size={14} /> The session desk · Free tool</span><h1 className="mt-5 text-[38px] font-medium leading-[1.08] tracking-tight sm:text-[54px]">Right market.<br />Right moment.</h1><p className="mt-4 max-w-[540px] text-base leading-relaxed text-gc-ink-muted">Follow the rhythm of six markets. See the active window, plan your session, and keep every clock in sync.</p></div>
      <Link to="/app" className="inline-flex items-center gap-2 self-start rounded-full bg-foreground px-5 py-3 text-sm text-background md:self-end">Open Terminal <ArrowUpRight size={16} /></Link>
    </section>
    <section aria-label="Live clocks" className="mb-8 grid gap-4 rounded-2xl border border-gc-line bg-gc-surface p-5 sm:grid-cols-3 sm:p-6">
      <div><span className="text-xs text-gc-ink-muted">Universal time · UTC</span><p data-testid="utc-clock" className="mt-2 text-[28px] tabular-nums tracking-tight">{clock("UTC")}</p></div>
      <div><span className="text-xs text-gc-ink-muted">Your local time</span><p className="mt-2 text-[28px] tabular-nums tracking-tight">{clock(tz)}</p></div>
      <div className="flex flex-col justify-center gap-2"><span className="flex items-center gap-2 text-sm"><MapPin size={16} /> {tz.replaceAll("_", " ")}</span><span className="text-xs text-gc-ink-muted">Detected from your device · updates live</span></div>
    </section>
    <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-medium">Choose your market</h2><span className="text-xs text-gc-ink-muted">06 markets</span></div>
    <div className="grid grid-cols-6 gap-2 sm:gap-3">{KILLZONE_MARKETS.map(m => <button key={m.key} aria-label={`Select ${m.key}`} title={m.name} aria-pressed={selected.key === m.key} onClick={() => navigate({ search: { market: m.key }, resetScroll: false })} className={`flex min-h-20 items-center justify-center rounded-2xl border transition sm:min-h-24 ${selected.key === m.key ? "border-foreground bg-gc-surface ring-1 ring-foreground" : "border-gc-line bg-background hover:bg-gc-surface"}`}><MarketLogo market={m.key} /></button>)}</div>
    <section aria-label={`${selected.key} session details`} className="mt-5 overflow-hidden rounded-2xl border border-gc-line">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gc-surface p-5 sm:p-7"><div className="flex items-center gap-4"><MarketLogo market={selected.key} size={44} /><div><h2 className="text-xl font-medium">{selected.name}</h2><p className="mt-1 text-xs text-gc-ink-muted">{selected.region}</p></div></div><span className="rounded-full border border-gc-line bg-background px-3 py-2 text-xs">{!state ? "Syncing clock…" : !state.open ? "Outside regular hours" : state.active ? `IN · ${state.active.name}` : "OUT · Between windows"}</span></div>
      <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[1fr_240px]">
        <div><div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-medium">Activity windows</h3><span className="text-xs text-gc-ink-muted">{selected.clock === "UTC" ? "UTC reference" : selected.clock.replaceAll("_", " ")}</span></div>
        <div className="space-y-3">{selected.windows.map(w => <div key={w.name} className={`rounded-xl border p-4 ${state?.active?.name === w.name ? "border-foreground bg-gc-surface" : "border-gc-line"}`}><div className="flex justify-between gap-2 text-sm"><span className="font-medium">{w.name}</span><span className="tabular-nums">{formatHour(w.start)}–{formatHour(w.end)}</span></div><div className="mt-3 h-1.5 rounded-full bg-gc-surface" aria-hidden="true"><div className="h-full rounded-full bg-foreground" style={{ marginLeft: `${w.start / 24 * 100}%`, width: `${(w.end-w.start) / 24 * 100}%` }} /></div><p className="mt-3 text-xs text-gc-ink-muted">{localWindow(w.start, "UTC")}–{localWindow(w.end, "UTC")} UTC <span className="mx-2">/</span> {localWindow(w.start, tz)}–{localWindow(w.end, tz)} local</p></div>)}</div></div>
        <aside className="rounded-xl bg-gc-surface p-5"><Globe2 size={22} /><p className="mt-4 text-xs text-gc-ink-muted">SESSION STATUS</p><p className="mt-2 text-lg font-medium">{state?.active ? "Window is active" : state?.open ? "Next activity window" : "Plan your next session"}</p><p className="mt-3 text-sm leading-relaxed text-gc-ink-muted">{state?.active && now ? `Ends in ${Math.ceil((state.active.end - state.hour) * 60)} minutes.` : state?.open && state.next ? `${state.next.name} in ${Math.floor(state.next.hours)}h ${Math.floor((state.next.hours % 1) * 60)}m.` : "Weekends and regular cash-session hours are accounted for. Check your exchange or broker for holidays and special schedules."}</p></aside>
      </div>
    </section>
    <SessionActivity market={selected} {...(state ? { hour: state.hour } : {})} />
    <section className="mt-10"><h2 className="text-xl font-medium">The markets at a glance</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{KILLZONE_MARKETS.map(m => { const s = now ? activityState(m, now) : null; return <button key={m.key} aria-label={`View ${m.key} sessions`} onClick={() => navigate({ search: { market: m.key }, resetScroll: false })} className="flex items-center gap-4 rounded-xl border border-gc-line p-5 text-left transition hover:bg-gc-surface"><MarketLogo market={m.key} size={32} /><div className="min-w-0 flex-1"><p className="text-sm font-medium">{m.name}</p><p className="mt-1 text-xs text-gc-ink-muted">{s?.active ? s.active.name : s?.open ? "Between windows" : "Outside regular hours"}</p></div><ArrowUpRight size={15} /></button>; })}</div></section>
    <div className="mt-8 border-t border-gc-line pt-5 text-xs leading-relaxed text-gc-ink-muted"><p>Activity windows are a planning guide, not trade signals or guaranteed setups. Forex and Gold retain fixed UTC reference windows; index windows follow their local clock, including US daylight saving. Crypto trades 24/7. Holidays, early closes and broker maintenance are not included. Exchange logos identify the markets; no affiliation or endorsement is implied.</p><p className="mt-3">Regular cash hours: <a href="https://www.nseindia.in/static/market-data/market-timings" target="_blank" rel="noopener noreferrer" className="underline">NSE</a> · <a href="https://www.nasdaq.com/nasdaq-system-hours-of-operation" target="_blank" rel="noopener noreferrer" className="underline">Nasdaq</a></p></div>
  </main><SiteFooter /></div>;
}
