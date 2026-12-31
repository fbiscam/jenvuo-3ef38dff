import type { SwingEntryTrade, SwingHistoryBar } from './chart/swing-entry-history';
import { advanceBreakeven } from './chart/breakeven';
/** Shared with Terminal: closed 30M evidence, Gold pauses and 1R step-up stops. */
export const GOLD_SIGNAL_REPLAY_OPTIONS = {useVolume:false,strict30m:true,includeTradeHistory:true,signalAsset:'XAUUSD',stepTrailing:true} as const;
export type GoldSignal = { id: string; strategies: string[]; side: 'BUY'|'SELL'; entryAt: string; entry: number; sl: number; currentSl: number; tp1: number; tp2: number; tp3: number; breakevenAt: string|null; exitAt: string|null; exit: number|null; result: 'Win'|'Loss'|'Breakeven'|'Open'; r1: boolean; r2: boolean; r3: boolean; maxR?: number };
export type GoldSignalSnapshot = { days: string[]; minDay: string; maxDay: string; trades: GoldSignal[]; updatedAt: string; provider: string; coverageStart: string|null; originalTrades?: GoldSignal[]; stale?: boolean; error?: string };
/** Today plus the previous trading days (UTC), newest first. */
export function signalDays(now: number, count = 7): string[] { const date=new Date(now);date.setUTCHours(0,0,0,0);const days=[date.toISOString().slice(0,10)];while(days.length<count){date.setUTCDate(date.getUTCDate()-1);if(date.getUTCDay()!==0&&date.getUTCDay()!==6)days.push(date.toISOString().slice(0,10));}return days; }
/** Oldest UTC day the page may show: three calendar months back. The archive itself is never pruned. */
export function signalWindowStart(now: number): string { const d=new Date(now),day=d.getUTCDate(),first=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-3,1)),last=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();first.setUTCDate(Math.min(day,last));return first.toISOString().slice(0,10); }
export function signalDayAllowed(day: string|undefined, minDay: string, maxDay: string): day is string { return !!day&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day+'T00:00:00Z'))&&day>=minDay&&day<=maxDay; }
/** A breakeven exit that first reached 1:1 is shown and counted as a win. */
export function signalLabel(t: Pick<GoldSignal,'result'|'r1'>): string { return t.result==='Breakeven'&&t.r1?'Breakeven + Win':t.result; }
/** Closed trades only: wins are Win plus Breakeven that reached 1:1; open trades are excluded. */
export function signalWinRate(rows: GoldSignal[]) { const closed=rows.filter(t=>t.result!=='Open'),wins=closed.filter(t=>t.result==='Win'||t.result==='Breakeven'&&t.r1).length;return {wins,closed:closed.length,rate:closed.length?Math.round(wins/closed.length*100):null}; }
export function signalRow(t: SwingEntryTrade, strategies: string[], bars: SwingHistoryBar[]): GoldSignal {
  const sl=t.initialSl??t.sl, risk=Math.abs(t.entry-sl), sign=t.side==='BUY'?1:-1;
  const result=t.exitT===undefined?'Open':t.exitReason==='Breakeven'?'Breakeven':(t.exit??t.entry)===t.entry?'Breakeven':((t.exit??t.entry)-t.entry)*sign>0?'Win':'Loss';
  let maxR=0;
  if(risk>0){
    for(const b of bars){if(b.t<=t.entryT||t.exitT!==undefined&&b.t>t.exitT)continue;
      // A stop and target in one OHLC candle have unknown order: don't award its favorable wick.
      if(b.t===t.exitT&&(t.exitReason==='SL'||t.exitReason==='Breakeven'))break;
      maxR=Math.max(maxR,(t.side==='BUY'?b.h-t.entry:t.entry-b.l)/risk);
    }
  }
  if(t.breakevenT!==undefined)maxR=Math.max(maxR,1);
  const iso=(time:number)=>new Date(time+1800000).toISOString();
  return {id:`${t.entryT}-${t.side}`,strategies,side:t.side,entryAt:iso(t.entryT),entry:t.entry,sl,currentSl:t.sl,tp1:t.entry+sign*risk,tp2:t.entry+sign*2*risk,tp3:t.entry+sign*3*risk,breakevenAt:t.breakevenT===undefined?null:iso(t.breakevenT),exitAt:t.exitT===undefined?null:iso(t.exitT),exit:t.exit??null,result,r1:maxR>=1,r2:maxR>=2,r3:maxR>=3,maxR:Math.round(Math.max(0,maxR)*100)/100};
}
/** Initial SL distance in price points and 0.05-lot (5 oz) dollar risk. */
export function signalRisk(t:Pick<GoldSignal,'entry'|'sl'>, lot = 0.05) {
  const raw=Math.abs(t.entry-t.sl);
  return {points:Math.round(raw*100)/100,usd:Math.round(raw*100*lot*100)/100};
}
/** Uncapped highest reached risk multiple, with exit/step-stop fallback for older stored rows. */
export function signalMaxR(t:Pick<GoldSignal,'side'|'entry'|'sl'|'currentSl'|'exit'|'r1'|'r2'|'r3'|'maxR'>):number {
  if(t.maxR!==undefined&&Number.isFinite(t.maxR)&&t.maxR>=0)return Math.round(t.maxR*100)/100;
  let r=t.r3?3:t.r2?2:t.r1?1:0;
  const risk=Math.abs(t.entry-t.sl);
  if(risk>0){
    const sign=t.side==='BUY'?1:-1;
    if(t.exit!==null&&Number.isFinite(t.exit))r=Math.max(r,((t.exit-t.entry)*sign)/risk);
    const locked=((t.currentSl-t.entry)*sign)/risk;
    if(locked>0.01)r=Math.max(r,locked+1);
  }
  return Math.round(Math.max(0,r)*100)/100;
}
/** Format an R multiple as 1:R (e.g. 1:7.6, 1:10) or — when under 0.05R. */
export function formatRR(r:number):string {
  const rounded=Math.round(r*10)/10;
  if(!Number.isFinite(rounded)||rounded<=0)return '—';
  return '1:'+(Number.isInteger(rounded)?String(rounded):rounded.toFixed(1));
}
/** Minimum locked 0.05-lot profit on an open trade once 1:1 is reached (70% at 1R + 30% at current SL). */
export function signalLockedProfit(t:Pick<GoldSignal,'side'|'entry'|'currentSl'|'result'|'tp1'|'r1'>, lot = 0.05):number|null {
  if(t.result!=='Open'||!t.r1||!Number.isFinite(t.entry)||!Number.isFinite(t.currentSl)||!Number.isFinite(t.tp1))return null;
  const sign=t.side==='BUY'?1:-1;
  const lockedMove=Math.max(0,(t.currentSl-t.entry)*sign);
  return Math.round((Math.abs(t.tp1-t.entry)*0.7+lockedMove*0.3)*100*lot*100)/100;
}
/**
 * Owner-approved archive repair (Dec 28): replay the Terminal step-up stop (2R locks 1R, 3R locks 2R, ...)
 * over the trade's own closed candles. Entry, initial SL and targets never change; the exit moves only
 * when the stepped stop is hit at or before the recorded exit. Candles after the recorded exit are ignored.
 * A missing entry candle leaves the row untouched rather than guessing.
 */
export function stepTrailedSignal(row: GoldSignal, bars: SwingHistoryBar[]): GoldSignal {
  if(row.result==='Open'||row.exitAt===null||row.exit===null||!row.r2)return row;
  const entryT=Date.parse(row.entryAt)-1800000,exitT=Date.parse(row.exitAt)-1800000;
  const trade:SwingEntryTrade={t:entryT,entryT,side:row.side,entry:row.entry,sl:row.sl};
  // The feed can restate its spot scale uniformly: re-anchor the candles to the recorded entry close.
  const anchor=bars.find(b=>b.t===entryT);if(!anchor||!(anchor.c>0))return row;
  const k=row.entry/anchor.c;
  const window=bars.filter(b=>b.t>entryT&&b.t<=exitT).sort((a,b)=>a.t-b.t).map(b=>({t:b.t,o:b.o*k,h:b.h*k,l:b.l*k,c:b.c*k}));
  for(const bar of window){advanceBreakeven(trade,bar,false,true);if(trade.exitT!==undefined)break;}
  if((trade.lockedR??0)<1)return row;
  // Stepped stop not hit: the recorded exit stands, only the protected stop is shown.
  if(trade.exitT===undefined)return {...row,currentSl:trade.sl};
  const next=signalRow(trade,row.strategies,window);
  return {...next,id:row.id,entryAt:row.entryAt,sl:row.sl,tp1:row.tp1,tp2:row.tp2,tp3:row.tp3,breakevenAt:row.breakevenAt??next.breakevenAt};
}
export function signalCounts(rows: GoldSignal[]) { return {All:rows.length,Win:rows.filter(t=>t.result==='Win').length,Loss:rows.filter(t=>t.result==='Loss').length,Breakeven:rows.filter(t=>t.result==='Breakeven').length,Open:rows.filter(t=>t.result==='Open').length,'1:1':rows.filter(t=>t.r1).length,'1:2':rows.filter(t=>t.r2).length,'1:3':rows.filter(t=>t.r3).length}; }

export const SIGNAL_PERIODS = [7,30,45,90] as const;
const UTC_DAY = 86400000;
/** First day the page shows (owner-monitored results from Dec 21, 2026); older rows stay archived but hidden. Longer periods unlock as real days accumulate. */
export const SIGNAL_TRACKING_START = '2026-12-21';
const dayShift=(day:string,by:number)=>new Date(Date.parse(day+'T00:00:00Z')+by*UTC_DAY).toISOString().slice(0,10);
/** Last 7 days is always offered; 30/45/90 appear once that many days have passed since tracking started. */
export function signalPeriods(maxDay:string):number[] { const passed=Math.round((Date.parse(maxDay+'T00:00:00Z')-Date.parse(SIGNAL_TRACKING_START+'T00:00:00Z'))/UTC_DAY);return SIGNAL_PERIODS.filter(p=>p===7||passed>=p); }
/** Oldest day the page shows: the first Last-7-days window (six days before tracking started), inside the archive window. */
export function signalResultsStart(windowStart:string):string { const first=SIGNAL_TRACKING_START;return first>windowStart?first:windowStart; }
/** Inclusive UTC calendar-day range; never expands beyond the public archive window. With no valid choice it covers every shown day since tracking started (period 0). */
export function signalRange(search: {day?:string|undefined;from?:string|undefined;to?:string|undefined;period?:string|undefined},minDay:string,maxDay:string) {
  if(signalDayAllowed(search.day,minDay,maxDay))return {from:search.day,to:search.day,days:1,period:null};
  if(signalDayAllowed(search.from,minDay,maxDay)&&signalDayAllowed(search.to,minDay,maxDay)&&search.from<=search.to)
    return {from:search.from,to:search.to,days:Math.round((Date.parse(search.to)-Date.parse(search.from))/UTC_DAY)+1,period:null};
  const period=signalPeriods(maxDay).find(p=>p===Number(search.period))??0;
  if(!period)return {from:minDay,to:maxDay,days:Math.round((Date.parse(maxDay)-Date.parse(minDay))/UTC_DAY)+1,period:0};
  const from=new Date(Date.parse(maxDay+'T00:00:00Z')-(period-1)*UTC_DAY).toISOString().slice(0,10);
  const bounded=from<minDay?minDay:from;
  return {from:bounded,to:maxDay,days:Math.round((Date.parse(maxDay)-Date.parse(bounded))/UTC_DAY)+1,period};
}
/** Standard-contract simulation only: 100 oz/lot × 0.05 lot = 5 oz. Actual exits, not peak R milestones. */
export const SIGNAL_LOTS = [0.01, 0.02, 0.05, 0.10] as const;
export function signalLot(value: string | undefined): number {
  return SIGNAL_LOTS.find(lot => lot === Number(value)) ?? 0.05;
}
/** Weighted realized points, not the highest price excursion; standard 100 oz/lot. */
export function signalProfitBreakdown(t:Pick<GoldSignal,'side'|'entry'|'exit'|'result'>&Partial<Pick<GoldSignal,'tp1'|'r1'>>, lot = 0.05) {
  if(t.result==='Open'||t.exit===null||!Number.isFinite(t.exit)||!Number.isFinite(t.entry))return null;
  const move=(t.exit-t.entry)*(t.side==='BUY'?1:-1);
  const risk=t.tp1!==undefined&&Number.isFinite(t.tp1)?Math.abs(t.tp1-t.entry):0;
  const partial=!!t.r1&&risk>0;
  const bookedPoints=partial?risk*0.7:0,runnerPoints=move*(partial?0.3:1);
  const points=bookedPoints+runnerPoints;
  const round=(value:number)=>Math.round(value*100)/100;
  return {partial,points:round(points),exitPoints:round(move),realizedR:risk>0?points/risk:null,
    booked:round(bookedPoints*100*lot),runner:round(runnerPoints*100*lot),total:round(points*100*lot)};
}
export function signalProfit(t:Pick<GoldSignal,'side'|'entry'|'exit'|'result'>&Partial<Pick<GoldSignal,'tp1'|'r1'>>, lot = 0.05):number|null {
  return signalProfitBreakdown(t,lot)?.total ?? null;
}
export function signalPerformance(rows:GoldSignal[],selectedDays:number, lot = 0.05) {
  const winRate=signalWinRate(rows),profits=rows.map(row=>signalProfit(row,lot)).filter((p):p is number=>p!==null);
  return {...winRate,rate:selectedDays>=7?winRate.rate:null,total:rows.length,profit:Math.round(profits.reduce((sum,p)=>sum+p,0)*100)/100,priced:profits.length};
}
/** Only month/year options intersecting the permitted rolling three-month date window. */
export function signalMonths(minDay:string,maxDay:string) {
  const date=new Date(minDay.slice(0,7)+'-01T00:00:00Z'),months:string[]=[];
  while(date.toISOString().slice(0,7)<=maxDay.slice(0,7)) {months.push(date.toISOString().slice(0,7));date.setUTCMonth(date.getUTCMonth()+1);}
  return months;
}
