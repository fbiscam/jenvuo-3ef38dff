import { Link, useHydrated } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Trash2, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { getBotUsage, deleteBotAccount } from '@/lib/mt5-licenses.functions';
import { getCopierTrades } from '@/lib/terminal-copier.functions';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SESSION_GAP_MS, sessionEndCause } from '@/lib/mt5-licenses';
import { useAuthUser } from '@/hooks/useAuthUser';
import { settingsBtn } from '@/components/settings/SettingsCard';
import { JxFace } from '@/components/jxbot/JxBotFeatures';
import { shouldPoll } from '@/lib/poll';
import { copierDateRange,copierPreviousMonth,copierRangeHistory,type CopierUsageDays } from '@/lib/copier-usage';
import { ProfitBars, StackedBars } from '@/components/dashboard/ConsoleBars';

import { Calendar } from '@/components/ui/calendar';
import { Popover,PopoverContent,PopoverTrigger } from '@/components/ui/popover';
import type { DateRange } from 'react-day-picker';

const usd=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const plTone=(n:number)=>n>0?'pl-up':n<0?'pl-down':'text-muted-foreground';
export default function TerminalBotUsagePage({page,onPage,days=7,onDays,account,from,to,onFilter}:{page:number;onPage:(page:number)=>void;days?:CopierUsageDays;onDays?:(days:CopierUsageDays)=>void;account?:string;from?:string;to?:string;onFilter?:(filter:{account?:string;from?:string;to?:string})=>void}){
 const hydrated=useHydrated(),range=copierDateRange(days,from,to);const [calendarOpen,setCalendarOpen]=useState(false);
 const {user}=useAuthUser();const read=useServerFn(getBotUsage),trades=useServerFn(getCopierTrades),remove=useServerFn(deleteBotAccount);
 const client=useQueryClient();const [confirm,setConfirm]=useState<string|null>(null);
 const deletion=useMutation({mutationFn:remove,onSuccess:r=>{if(!r.ok){toast.error(r.error??'Could not remove account.');return;}setConfirm(null);toast.success('MT5 account history removed.');void client.invalidateQueries({queryKey:['bot-usage']});void client.invalidateQueries({queryKey:['copier-trades']});},onError:e=>toast.error(e.message)});
 const usage=useQuery({queryKey:['bot-usage',user?.id,account,range.from,range.to],queryFn:()=>read({data:{from:range.from,to:range.to}}),enabled:!!user,staleTime:15000,refetchOnWindowFocus:true,refetchInterval:()=>typeof document === "undefined" || shouldPoll(document.visibilityState) ? 15000 : false});
 const history=useQuery({queryKey:['copier-trades',user?.id,page,days,account,range.from,range.to],queryFn:()=>trades({data:{page,days,...(account?{account}:{}),from:range.from,to:range.to}}),enabled:!!user,staleTime:15000,refetchOnWindowFocus:true,refetchInterval:()=>typeof document === "undefined" || shouldPoll(document.visibilityState) ? 15000 : false});
 const latest=new Map<string,NonNullable<typeof usage.data>['rows'][number]>();for(const row of usage.data?.rows??[])latest.set(row.mt5_account,row);
 const total=history.data?.totals;
 const profitHistory=history;
 const daily=copierRangeHistory(total?.daily??[],range.from,range.to);
 const monthNet=total?.net??0,monthDeals=total?.closed_deals??0,tradingDays=daily.filter(d=>d.deals>0).length;
 const formatDay=(day:string)=>new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
 const rangeLabel=hydrated?formatDay(range.from)+' – '+formatDay(range.to):'Selected UTC dates';
 const connected=[...latest.values()].filter(row=>(!account||row.mt5_account===account)&&Date.now()-Date.parse(row.updated_at)<=SESSION_GAP_MS).length;
 return <section className="terminal-bot-page mx-auto min-w-0 w-full max-w-[1100px] space-y-6 pb-10 text-foreground" aria-label="Bot Usage">
  <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><JxFace className="size-7" motion="nod"/><div><h1 className="text-[30px] font-normal tracking-tight sm:text-[34px]">Bot Usage</h1></div></div><div className="flex flex-wrap items-center gap-2"><Select value={from||to?(from===copierPreviousMonth().from&&to===copierPreviousMonth().to?"month":"custom"):String(days)} onValueChange={v=>{if(v==='month'){const month=copierPreviousMonth();onFilter?.(month);}else onDays?.(v==='9'?9:v==='30'?30:7);}}><SelectTrigger className="w-40" aria-label="Profit period"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="9">Last 9 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem><SelectItem value="month">Last calendar month</SelectItem><SelectItem value="custom" disabled>Custom dates</SelectItem></SelectContent></Select><Link to="/dashboard/usage" className={settingsBtn}>API Usage</Link><Link to="/dashboard/jx-bot" className={settingsBtn}>Manage IPs</Link></div></div>
  <div className="space-y-2">
   <p className="revival-settings-lead !mt-0 truncate" title="Gold M30 activity, connections and reported profit.">Gold M30 activity, connections and reported profit.</p>
   <p className="revival-usage-updated !mt-0" role="status">{usage.isFetching||history.isFetching||profitHistory.isFetching?"Updating…":"Reports refresh every 15 seconds while this page is visible"}</p>
  </div>
  {(usage.isError||history.isError||profitHistory.isError)&&<div role="alert">Could not load bot activity. <button className={settingsBtn} onClick={()=>{void usage.refetch();void history.refetch();void profitHistory.refetch();}}>Try again</button></div>}
  <div aria-label="Bot activity filters" className="console-card flex flex-wrap items-center gap-3 p-4">
   <Select value={account??'all'} onValueChange={v=>onFilter?.({account:v==='all'?undefined:v})}><SelectTrigger className="w-52" aria-label="MT5 account"><SelectValue placeholder="All accounts"/></SelectTrigger><SelectContent><SelectItem value="all">All accounts</SelectItem>{[...new Set([...latest.keys(),...(total?.accounts??[]),...(account?[account]:[])])].sort().map(a=><SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
   <Popover open={calendarOpen} onOpenChange={setCalendarOpen}><PopoverTrigger asChild><button className={settingsBtn} aria-label="Choose bot dates"><CalendarDays size={16}/>{rangeLabel}</button></PopoverTrigger><PopoverContent align="end" className="w-auto max-w-[calc(100vw-24px)]"><BotDatePicker key={rangeLabel+calendarOpen} from={range.from} to={range.to} minDay={total?.min_day??copierPreviousMonth().from} onApply={(from,to)=>{onFilter?.({from,to});setCalendarOpen(false);}}/></PopoverContent></Popover>
   <span className="text-xs text-muted-foreground">Day · UTC</span>
  </div>
  <div className="revival-usage-cards">
   <section className="revival-usage-card"><div className="revival-usage-row"><h2>Net closed P/L</h2><strong className={total?plTone(total.net):'text-muted-foreground'}>{total?usd(total.net):'—'}</strong></div><p>{rangeLabel} · Includes commission and swap</p></section>
   <section className="revival-usage-card"><div className="revival-usage-row"><h2>Bot connection</h2><strong className={usage.isPending?'text-muted-foreground':connected?'pl-up':'pl-down'}>{usage.isPending?'Checking…':connected?'ON':'OFF'}</strong></div><p>{connected} connected account{connected===1?'':'s'} · {account?1:latest.size} reported</p></section>
   <section className="revival-usage-card"><h2>Made in this period</h2><dl className="revival-usage-made">{[['Closed deals',total?.closed_deals??'—'],['Active positions',total?.open_positions??'—'],['Floating P/L',total?usd(total.floating):'—']].map(([title,value])=><div key={title}><dt>{title}</dt><dd className={title==='Floating P/L'&&total?plTone(total.floating):undefined}>{value}</dd></div>)}</dl></section>
  </div>
  <section aria-label="Profit history">
   <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-lg font-medium">Profit history</h2><span className="text-sm text-muted-foreground">{rangeLabel} · UTC</span></div>
   {profitHistory.isPending?<p role="status" className="py-8 text-sm text-muted-foreground">Loading profit history…</p>:profitHistory.isError?<p role="alert">Could not load profit history.</p>:<div className="grid grid-cols-1 gap-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
    <section className="console-card flex min-h-[420px] min-w-0 flex-col p-4 sm:p-5">
     <h3 className="text-[13px] text-muted-foreground">Net P/L</h3><p className={`mt-1 text-[22px] font-medium tabular-nums ${plTone(monthNet)}`}>{usd(monthNet)}</p>
     <ProfitBars className="mt-4 flex-1" days={daily.map(d=>({date:d.day,v:d.net}))} format={usd}/>
     <div className="mt-4 flex flex-wrap justify-center gap-5 text-xs"><span className="pl-up">Profit</span><span className="pl-down">Loss</span></div>
     {!monthDeals&&<p className="mt-2 text-center text-sm text-muted-foreground">No closed trades in the selected period.</p>}
    </section>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
     <section className="console-card flex min-h-[200px] min-w-0 flex-col p-4"><h3 className="text-[13px] text-muted-foreground">Closed deals</h3><p className="mt-1 text-[20px] font-medium tabular-nums">{monthDeals}</p><StackedBars className="mt-3 flex-1" days={daily.map(d=>({date:d.day,v:d.deals}))} keys={['v']} colors={['var(--muted-foreground)']} baseline="var(--border)" format={v=>`${v} closed deals`} compact/></section>
     <section className="console-card flex min-h-[200px] min-w-0 flex-col p-4"><h3 className="text-[13px] text-muted-foreground">Trading days</h3><p className="mt-1 text-[20px] font-medium tabular-nums">{tradingDays} / {daily.length}</p><StackedBars className="mt-3 flex-1" days={daily.map(d=>({date:d.day,v:d.deals>0?1:0}))} keys={['v']} colors={['var(--muted-foreground)']} baseline="var(--border)" format={v=>v?'Closed deals reported':'No closed deals'} compact/></section>
    </div>
   </div>}
  </section>
  <div className="rounded-md border border-border bg-card"><h2 className="border-b border-border p-5 text-lg font-medium">MT5 accounts</h2><div className="divide-y divide-border">{[...latest.values()].filter(row=>!account||row.mt5_account===account).map(row=>{const live=Date.now()-Date.parse(row.updated_at)<=SESSION_GAP_MS;const block=usage.data?.deleteBlock[row.mt5_account];return <div key={row.mt5_account} className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"><div><div className="flex flex-wrap items-center gap-2"><p className={`bot-connection-pill inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${live?'pl-up':'pl-down'}`}><span className="size-2 rounded-full bg-current"/>{live?'ON':'OFF · Stale report'}</p><p className="font-medium">{row.mt5_account}</p>{!block&&!live&&<button type="button" className={settingsBtn} aria-label={`Delete MT5 account ${row.mt5_account}`} disabled={deletion.isPending} title="Remove inactive account history" onClick={()=>setConfirm(row.mt5_account)}><Trash2 size={14}/></button>}</div></div><div><p className="text-sm text-muted-foreground">Balance / Equity</p><p className="mt-1">{usd(row.balance)} / {usd(row.equity)}</p></div><div><p className="text-sm text-muted-foreground">Reported today P/L</p><p className={`mt-1 ${plTone(row.today_profit)}`}>{usd(row.today_profit)}</p></div><div><p className="text-sm text-muted-foreground">Open positions / Lots</p><p className="mt-1">{row.open_trades} / {row.open_lots.toFixed(2)}</p></div><p className="text-xs text-muted-foreground sm:col-span-2 lg:col-span-4">Last report {new Date(row.updated_at).toLocaleString()} · Floating account P/L <span className={plTone(row.equity-row.balance)}>{usd(row.equity-row.balance)}</span></p></div>;})}{!latest.size&&<p className="p-5 text-sm text-muted-foreground">No MT5 reports in this view. Connect JX V4.09 from the Bot page.</p>}</div></div>
  <div className="rounded-md border border-border bg-card"><h2 className="border-b border-border p-5 text-lg font-medium">Trades · {rangeLabel}</h2><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="border-b border-border text-muted-foreground"><tr>{['Time','Account','Trade','Status','Lots','Entry / Exit','Net P/L'].map(h=><th key={h} className="p-4 font-normal">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">{history.data?.rows.map(t=><tr key={t.id}><td className="p-4">{new Date(t.occurred_at).toLocaleString()}</td><td className="p-4">{t.mt5_account}</td><td className="p-4">{t.side} {t.symbol}</td><td className="p-4">{t.status==='open'?(Date.now()-Date.parse(t.updated_at)<=SESSION_GAP_MS?'Active':'Last reported open · stale'):'Closed deal'}</td><td className="p-4">{Number(t.volume).toFixed(2)}</td><td className="p-4">{Number(t.entry).toFixed(2)} / {t.exit===null?'—':Number(t.exit).toFixed(2)}</td><td className={`p-4 ${plTone(Number(t.profit)+Number(t.commission)+Number(t.swap))}`}>{usd(Number(t.profit)+Number(t.commission)+Number(t.swap))}</td></tr>)}</tbody></table></div>{!history.data?.rows.length&&<p className="p-5 text-sm text-muted-foreground">{history.isPending?'Loading trades…':'No receiver trades reported yet.'}</p>}<div className="flex items-center justify-between gap-3 border-t border-border p-4"><button className={settingsBtn} disabled={!page} onClick={()=>onPage(page-1)}>Previous</button><span className="text-sm">Page {page+1}</span><button className={settingsBtn} disabled={(page+1)*50>=(history.data?.count??0)} onClick={()=>onPage(page+1)}>Next</button></div></div>
  <div className="rounded-md border border-border bg-card"><h2 className="border-b border-border p-5 text-lg font-medium">ON / OFF history</h2><div className="divide-y divide-border">{usage.data?.sessions.filter(s=>(!account||s.mt5_account===account)&&s.started_at<range.end&&s.last_seen_at>=range.start).map(s=><div key={s.id} className="flex flex-wrap justify-between gap-3 p-4 text-sm"><span>Account {s.mt5_account} · {sessionEndCause(s,Date.now()).label}</span><span className="text-muted-foreground">{new Date(s.started_at).toLocaleString()} → {s.ended_at?new Date(s.ended_at).toLocaleString():'Last seen '+new Date(s.last_seen_at).toLocaleString()}</span></div>)}{!usage.data?.sessions.length&&<p className="p-5 text-sm text-muted-foreground">No sessions reported yet.</p>}</div></div>
  <p className="text-xs leading-5 text-muted-foreground">{"\n"}</p>
  <Dialog open={!!confirm} onOpenChange={v=>{if(!v&&!deletion.isPending)setConfirm(null);}}><DialogContent><DialogTitle>Delete MT5 account history?</DialogTitle><p className="text-sm text-muted-foreground">Remove reports, sessions and trade history for account {confirm}? This cannot be undone. Active or linked JX Bot accounts cannot be removed. This does not close broker positions.</p><div className="flex justify-end gap-2"><button className={settingsBtn} disabled={deletion.isPending} onClick={()=>setConfirm(null)}>Cancel</button><button className={settingsBtn} disabled={deletion.isPending} onClick={()=>{if(confirm)deletion.mutate({data:{account:confirm}});}}>{deletion.isPending?'Deleting…':'Delete account'}</button></div></DialogContent></Dialog>
 </section>;
}

export function BotDatePicker({from,to,minDay,onApply}:{from:string;to:string;minDay:string;onApply:(from:string,to:string)=>void}){
 const local=(s:string)=>{const [y,m,d]=s.split('-').map(Number);return new Date(y??2027,(m??1)-1,d??1);};
 const key=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const [dates,setDates]=useState<DateRange|undefined>({from:local(from),to:local(to)}),[month,setMonth]=useState(local(to));
 const today=new Date(),months:string[]=[];let cursor=local(minDay);cursor.setDate(1);while(cursor<=today){months.push(key(cursor).slice(0,7));cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1);}
 return <div className="space-y-3"><h3 className="text-sm font-medium">Choose account activity dates</h3><Select value={key(month).slice(0,7)} onValueChange={v=>setMonth(local(v+'-01'))}><SelectTrigger aria-label="Calendar month and year"><SelectValue/></SelectTrigger><SelectContent>{months.map(m=><SelectItem key={m} value={m}>{local(m+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</SelectItem>)}</SelectContent></Select><Calendar mode="range" month={month} onMonthChange={setMonth} selected={dates} onSelect={setDates} startMonth={local(minDay)} endMonth={today} disabled={{before:local(minDay),after:today}} showOutsideDays={false}/><button className={settingsBtn} disabled={!dates?.from} onClick={()=>{if(dates?.from)onApply(key(dates.from),key(dates.to??dates.from));}}>Apply dates</button></div>;
}
