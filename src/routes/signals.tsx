import {createFileRoute,useHydrated} from '@tanstack/react-router';
import {queryOptions,useQueryClient,useSuspenseQuery} from '@tanstack/react-query';
import {z} from 'zod';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {WaveHero} from '@/components/site/page-primitives';
import {StreamWave} from '@/components/site/dotted-graphics';
import {InternalActionLink} from '@/components/site/action-link';
import {MarketLogo} from '@/components/killzones/MarketLogo';
import {getGoldSignals,refreshGoldSignals} from '@/lib/gold-signals.functions';
import {formatRR,SIGNAL_LOTS,signalLot,signalProfitBreakdown,signalCounts,signalLabel,signalLockedProfit,signalMaxR,signalMonths,signalPerformance,signalPeriods,signalProfit,signalRange,signalRisk} from '@/lib/gold-signals';
import {Calendar} from '@/components/ui/calendar';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';
import {CalendarDays} from 'lucide-react';
import {useEffect,useRef,useState} from 'react';
import type {DateRange} from 'react-day-picker';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
const options=()=>queryOptions({queryKey:['public-gold-signals'],queryFn:()=>getGoldSignals(),staleTime:300000});
export const Route=createFileRoute('/signals')({
 validateSearch:z.object({day:z.string().optional(),from:z.string().optional(),to:z.string().optional(),period:z.string().optional(),result:z.string().optional(),strategy:z.string().optional(),history:z.string().optional(),lot:z.string().optional()}),
 loader:({context})=>context.queryClient.ensureQueryData(options()).then(()=>{}),
 head:()=>({meta:[{title:'Gold 30M Signals & Results — Jenvu'},{name:'description',content:'XAU/USD 30-minute Sweep and Price action setups, UTC entries, risk levels and candle-based outcomes.'},{property:'og:title',content:'Gold 30M Signals & Results — Jenvu'},{property:'og:description',content:'The last seven trading days and a three-month calendar. Closed-candle results, not broker executions.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}],links:[{rel:'canonical',href:'https://jenvu.com/signals'}]}),
 errorComponent:()=> <div className="p-12 text-center">Signals could not load. Please refresh to try again.</div>,
 notFoundComponent:()=> <div className="p-12">Signals not found.</div>,component:SignalsPage,
});
function SignalsPage(){
 const hydrated=useHydrated();
 const queryClient=useQueryClient();
 const {data}=useSuspenseQuery(options()),search=Route.useSearch(),navigate=Route.useNavigate();
 const [pick,setPick]=useState(false);
 const refreshedRef=useRef<string|null>(null);
 useEffect(()=>{
  if(!data.stale)return;
  const key=data.updatedAt||'init';
  if(refreshedRef.current===key)return;
  refreshedRef.current=key;
  refreshGoldSignals().then(fresh=>{
   if(!fresh.error)queryClient.setQueryData(['public-gold-signals'],fresh);
  }).catch(()=>{});
 },[data.stale,data.updatedAt,queryClient]);
 const range=signalRange(search,data.minDay,data.maxDay),periods=signalPeriods(data.maxDay);
 const dayName=(day:string,long=true)=>new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',weekday:long?'long':'short',day:'2-digit',month:'short',year:'numeric'});
 const setDay=(day:string)=>navigate({search:prev=>({...prev,day,from:undefined,to:undefined,period:undefined}),resetScroll:false});
 const setPeriod=(period:number)=>navigate({search:prev=>({...prev,period:period?String(period):undefined,day:undefined,from:undefined,to:undefined}),resetScroll:false});
 const rangeLabel=range.days===1?dayName(range.from):`${dayName(range.from,false)} – ${dayName(range.to,false)}`;
 const selectedTrades=data.trades;
 const dayRows=selectedTrades.filter(t=>t.entryAt.slice(0,10)>=range.from&&t.entryAt.slice(0,10)<=range.to&&(!search.strategy||t.strategies.includes(search.strategy)));
 const lot=signalLot(search.lot);
 const counts=signalCounts(dayRows),performance=signalPerformance(dayRows,range.days,lot),rows=dayRows.filter(t=>!search.result||search.result==='All'||(['1:1','1:2','1:3'].includes(search.result)?search.result==='1:1'?t.r1:search.result==='1:2'?t.r2:t.r3:t.result===search.result));
 const money=(n:number)=>`${n>0?'+':n<0?'−':''}$${Math.abs(n).toFixed(2)}`;
 const number=(n:number)=>n.toFixed(2),time=(iso:string)=>new Date(iso).toLocaleString('en-GB',{timeZone:'UTC',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})+' UTC';
 return <div className="site-public public-cloudflare signals-page min-h-dvh bg-background text-foreground"><SiteHeader/><WaveHero label="The signal desk · XAU/USD 30M" title={['Gold setups.','Clear outcomes.']} description="Sweep and Price action in one view. Follow closed-candle entries, risk levels and results, with every time in UTC." artwork={<StreamWave/>} actions={<InternalActionLink to="/dashboard/terminal" variant="primary">Open Terminal</InternalActionLink>}/><main className="mx-auto mt-12 max-w-[1232px] px-6 pb-16">
 <section className="flex flex-wrap items-center justify-between gap-4 border border-gc-line bg-gc-surface p-6"><div className="flex items-center gap-4"><MarketLogo market="XAUUSD" size={44}/><div><h2 className="text-xl">XAU/USD · Gold</h2><p className="mt-1 text-sm text-gc-ink-muted">30-minute timeframe · UTC</p></div></div><div className="text-xs text-gc-ink-muted">{data.updatedAt?'Last snapshot: '+time(data.updatedAt):'Waiting for verified candle history'}</div></section>
 {data.error&&<p role="alert" className="mt-4 border border-gc-line p-4">{data.error}</p>}
 {data.stale&&<p role="status" className="mt-4 border border-gc-line p-4 text-sm">History catch-up in progress. Totals are partial until the replay reaches the latest closed candle.</p>}
 <section aria-label="Date selection" className="signal-date-panel mt-6 border border-gc-line p-5">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base">Results by date</h2><p className="mt-1 text-xs text-gc-ink-muted">{rangeLabel} · {range.days} UTC {range.days===1?'day':'days'}</p></div>
 <Popover open={pick} onOpenChange={setPick}><PopoverTrigger asChild><button type="button" className="signal-filter inline-flex items-center gap-2" aria-label="Choose dates"><CalendarDays className="size-4" aria-hidden/>Choose dates</button></PopoverTrigger><PopoverContent align="end" collisionPadding={16} sticky="always" style={{maxHeight:'min(80dvh, var(--radix-popover-content-available-height))',overflowY:'auto'}} className="signals-calendar w-auto max-w-[calc(100vw-24px)] rounded-xl border-gc-line p-0"><SignalDatePicker key={`${range.from}-${range.to}-${pick}`} minDay={data.minDay} maxDay={data.maxDay} from={range.from} to={range.to} periods={periods} onPeriod={p=>{setPeriod(p);setPick(false);}} onApply={(from,to)=>{navigate({search:prev=>({...prev,from,to,day:undefined,period:undefined}),resetScroll:false});setPick(false);}}/></PopoverContent></Popover></div>
 <div aria-label="Date ranges" className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"><button className="signal-filter" aria-pressed={range.period===0} onClick={()=>setPeriod(0)}>All since {dayName(data.minDay,false)}</button>{periods.map(p=><button key={p} className="signal-filter" aria-pressed={range.period===p} onClick={()=>setPeriod(p)}>Last {p} days</button>)}</div>
 {periods.length<4&&<p className="mt-3 text-xs text-gc-ink-muted">Longer ranges appear as history becomes available.</p>}
 <div aria-label="Trading days" className="mt-4 flex flex-wrap gap-2 border-t border-gc-line pt-4">{data.days.filter(day=>day>=data.minDay).map((day,i)=><button key={day} aria-pressed={range.days===1&&day===range.from} className="signal-filter" onClick={()=>setDay(day)}>{i===0?'Today · ':''}{new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',weekday:'long',day:'2-digit',month:'short'})}</button>)}</div></section>
 <div aria-label="Strategies" data-ready={hydrated} className="mt-4 flex flex-wrap gap-2 px-5">{['Both strategies','Sweep','Price action'].map(s=><button key={s} className="signal-filter" aria-pressed={(search.strategy??'Both strategies')===s} onClick={()=>navigate({search:prev=>({...prev,strategy:s==='Both strategies'?undefined:s}),resetScroll:false})}>{s}</button>)}</div>
 <section aria-label="Period performance" className="signal-winrate mt-6 border border-gc-line bg-gc-surface p-6">
 <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-gc-ink-muted">{rangeLabel} · Both results and profit use the selected strategy</p><Select value={lot.toFixed(2)} onValueChange={lot=>navigate({search:prev=>({...prev,lot}),resetScroll:false})}><SelectTrigger aria-label="Lot size" className="w-36"><SelectValue/></SelectTrigger><SelectContent>{SIGNAL_LOTS.map(lot=><SelectItem key={lot} value={lot.toFixed(2)}>{lot.toFixed(2)} lot</SelectItem>)}</SelectContent></Select></div>
 <div className="mt-4 grid gap-6 sm:grid-cols-3"><div><p className="text-sm">Total trades</p><strong className="mt-2 block text-4xl font-medium tabular-nums">{performance.total}</strong></div>
 {range.days>=7?<div aria-label="Win rate"><p className="text-sm">Win rate</p><strong className="signal-text-win mt-2 block text-4xl font-medium tabular-nums">{performance.rate===null?'—':performance.rate+'%'}</strong><p className="mt-2 text-xs text-gc-ink-muted">{performance.wins} of {performance.closed} closed trades</p></div>:<div><p className="text-sm">Period too short</p><p className="mt-2 text-xs text-gc-ink-muted">Select at least 7 days to show win rate.</p></div>}
 <div aria-label="Estimated profit"><p className="text-sm">Estimated gross profit · {lot.toFixed(2)} lot</p><strong className={`mt-2 block text-4xl font-medium tabular-nums signal-text-${performance.profit<0?'loss':performance.profit>0?'win':'breakeven'}`}>{performance.priced?money(performance.profit):'—'}</strong><p className="mt-2 text-xs text-gc-ink-muted">{performance.priced} closed trades with exit prices</p></div></div>
 <p className="mt-5 border-t border-gc-line pt-4 text-xs leading-relaxed text-gc-ink-muted">{lot.toFixed(2)} lot ({(lot*100).toFixed(2)} oz) closed-candle XAU/USD 30M results with current Gold entry filters and 1R step-up trailing. Trades reaching 1:1 book 70% ({(lot*0.7).toFixed(3)} lot) at 1:1 and trail 30% ({(lot*0.3).toFixed(3)} lot) to exit; others close full {lot.toFixed(2)} lot at exit. Excludes open trades, spread, fees and slippage; not broker fills.</p></section>
 <div aria-label="Signal results" className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">{Object.entries(counts).map(([label,count])=><button key={label} className={`signal-stat signal-${label.toLowerCase().replace(':','')}`} aria-pressed={(search.result??'All')===label} onClick={()=>navigate({search:prev=>({...prev,result:label}),resetScroll:false})}><span className="text-xs">{label==='All'?'Total trades':label==='Win'?'Wins':label==='Loss'?'Losses':label==='Breakeven'?'Breakeven + Win':label}</span><strong className="mt-2 block text-2xl font-medium tabular-nums">{count}</strong></button>)}</div>
 <section aria-label="Gold trades" className="mt-6 border border-gc-line"><div className="border-b border-gc-line p-5"><h2 className="text-lg">{rangeLabel} · Trade log</h2><p className="mt-2 text-xs text-gc-ink-muted">1:1 / 1:2 / 1:3 and Max RR show peak excursions, not realized profit. Weighted points/R include the 70/30 split. Gold pip conventions differ by broker; price points are shown directly. Breakeven + Win reached 1:1 before the stop returned to entry. TP levels are risk references, not guaranteed exits.</p></div>
 {!rows.length?<p className="p-8 text-center text-sm text-gc-ink-muted">{data.error?'Results unavailable for this view.':'No qualifying closed-candle trades in this view.'}</p>:<div className="overflow-x-auto"><table className="w-full min-w-[980px] text-left text-sm"><thead className="bg-gc-surface text-xs text-gc-ink-muted"><tr>{['Entry time · UTC','Strategy / Side','Entry','Initial SL · Risk','Max RR · Targets','Breakeven / Current SL','Result / Exit',`Profit · ${lot.toFixed(2)} lot`].map(h=><th key={h} className="p-4 font-normal">{h}</th>)}</tr></thead><tbody>{rows.map(t=>{const risk=signalRisk(t,lot),peakR=signalMaxR(t),profit=signalProfit(t,lot),locked=signalLockedProfit(t,lot),breakdown=signalProfitBreakdown(t,lot),shown=profit??locked;return <tr key={t.id} className="border-t border-gc-line"><td className="p-4 whitespace-nowrap">{time(t.entryAt)}</td><td className="p-4"><span>{t.strategies.join(' + ')}</span><strong className={`mt-2 block signal-text-${t.side==='BUY'?'win':'loss'}`}>{t.side}</strong></td><td className="p-4 tabular-nums">{number(t.entry)}</td><td className="p-4 tabular-nums"><div>{number(t.sl)}</div><div className="mt-1 text-xs text-gc-ink-muted">−${risk.usd.toFixed(2)} ({risk.points.toFixed(2)} pts)</div></td><td className="p-4 tabular-nums"><strong className={`block ${peakR>=1?'signal-text-win':'text-gc-ink-muted'}`}>{formatRR(peakR)}</strong><div className="mt-1 text-xs text-gc-ink-muted">1R {number(t.tp1)}{t.r1?' ✓':''}</div><div className="text-xs text-gc-ink-muted">2R {number(t.tp2)}{t.r2?' ✓':''}</div><div className="text-xs text-gc-ink-muted">3R {number(t.tp3)}{t.r3?' ✓':''}</div></td><td className="p-4"><div>{t.breakevenAt?time(t.breakevenAt):'Not reached'}</div><div className="mt-1 tabular-nums">SL {number(t.currentSl)}</div></td><td className="p-4"><strong className={`signal-text-${t.result.toLowerCase()}`}>{signalLabel(t)}</strong><div className="mt-1">{t.exit===null?'Still open':number(t.exit)}</div>{t.exitAt&&<div className="mt-1 text-xs text-gc-ink-muted">{time(t.exitAt)}</div>}</td><td className={`p-4 whitespace-nowrap tabular-nums signal-text-${(shown??0)<0?'loss':(shown??0)>0?'win':'breakeven'}`}><div>{shown===null?'—':money(shown)}</div>{breakdown&&<div className="mt-2 text-xs leading-relaxed text-gc-ink-muted"><div>Exit move: {breakdown.exitPoints.toFixed(2)} pts</div><div>Weighted: {breakdown.points.toFixed(2)} pts · {breakdown.realizedR===null?'—':`${breakdown.realizedR.toFixed(2)}R`}</div>{breakdown.partial?<><div>70% at 1R: {money(breakdown.booked)}</div><div>30% at exit: {money(breakdown.runner)}</div></>:<div>100% at exit</div>}</div>}{profit===null&&locked!==null&&<div className="mt-1 text-xs text-gc-ink-muted">Locked min</div>}</td></tr>;})}</tbody></table></div>}</section>
 <p className="mt-6 text-xs leading-relaxed text-gc-ink-muted">Reconstructed from closed Terminal candles, not recorded orders or broker fills. Stops take priority when wick order is unknown. Breakeven is guidance, not a guarantee; fees, spread and slippage are excluded. Historical feed revisions and live/forming-candle guidance can differ. {data.coverageStart&&`Available candle history starts ${time(data.coverageStart)}.`} Trading involves risk.</p></main><SiteFooter/></div>;
}

function SignalDatePicker({minDay,maxDay,to,periods,onPeriod,onApply}:{minDay:string;maxDay:string;from:string;to:string;periods:number[];onPeriod:(period:number)=>void;onApply:(from:string,to:string)=>void}) {
 const local=(day:string)=>{const [y,m,d]=day.split('-').map(Number);return new Date(y??1970,(m??1)-1,d??1);};
 const key=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const [dates,setDates]=useState<DateRange|undefined>();
 const [month,setMonth]=useState(local(to));
 const months=signalMonths(minDay,maxDay),monthKey=key(month).slice(0,7);
 return <div className="signal-picker">
 <div className="border-b border-gc-line p-4"><p className="text-sm font-medium">Choose your period</p><div className="mt-3 grid grid-cols-2 gap-2">{periods.map(p=><button type="button" key={p} className="signal-filter" onClick={()=>onPeriod(p)}>Last {p} days</button>)}</div></div>
 <div className="px-4 pt-3"><Select value={monthKey} onValueChange={m=>setMonth(local(m+'-01'))}><SelectTrigger aria-label="Calendar month and year"><SelectValue/></SelectTrigger><SelectContent>{months.map(m=><SelectItem key={m} value={m}>{new Date(m+'-01T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',month:'long',year:'numeric'})}</SelectItem>)}</SelectContent></Select></div>
 <Calendar mode="range" month={month} onMonthChange={setMonth} selected={dates} onSelect={setDates} startMonth={local(minDay)} endMonth={local(maxDay)} disabled={{before:local(minDay),after:local(maxDay)}} excludeDisabled showOutsideDays={false}/>
 <div className="border-t border-gc-line p-4"><p className="mb-3 text-xs text-gc-ink-muted">Recorded results only. Choose start &amp; end date.</p><button type="button" className="signal-filter w-full" disabled={!dates?.from} onClick={()=>{if(dates?.from)onApply(key(dates.from),key(dates.to??dates.from));}}>Apply dates</button></div></div>;
}
