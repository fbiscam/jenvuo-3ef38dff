import type { SwingEntryTrade, SwingHistoryBar } from './chart/swing-entry-history';
export type GoldSignal = { id: string; strategies: string[]; side: 'BUY'|'SELL'; entryAt: string; entry: number; sl: number; currentSl: number; tp1: number; tp2: number; tp3: number; breakevenAt: string|null; exitAt: string|null; exit: number|null; result: 'Win'|'Loss'|'Breakeven'|'Open'; r1: boolean; r2: boolean; r3: boolean };
export type GoldSignalSnapshot = { days: string[]; minDay: string; maxDay: string; trades: GoldSignal[]; updatedAt: string; provider: string; coverageStart: string|null; error?: string };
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
  for(const b of bars){if(b.t<=t.entryT||t.exitT!==undefined&&b.t>t.exitT)continue;
    // A stop and target in one OHLC candle have unknown order: don't award its favorable wick.
    if(b.t===t.exitT&&(t.exitReason==='SL'||t.exitReason==='Breakeven'))break;
    maxR=Math.max(maxR,(t.side==='BUY'?b.h-t.entry:t.entry-b.l)/risk);
  }
  if(t.breakevenT!==undefined)maxR=Math.max(maxR,1);
  const iso=(time:number)=>new Date(time+1800000).toISOString();
  return {id:`${t.entryT}-${t.side}`,strategies,side:t.side,entryAt:iso(t.entryT),entry:t.entry,sl,currentSl:t.sl,tp1:t.entry+sign*risk,tp2:t.entry+sign*2*risk,tp3:t.entry+sign*3*risk,breakevenAt:t.breakevenT===undefined?null:iso(t.breakevenT),exitAt:t.exitT===undefined?null:iso(t.exitT),exit:t.exit??null,result,r1:maxR>=1,r2:maxR>=2,r3:maxR>=3};
}
export function signalCounts(rows: GoldSignal[]) { return {All:rows.length,Win:rows.filter(t=>t.result==='Win').length,Loss:rows.filter(t=>t.result==='Loss').length,Breakeven:rows.filter(t=>t.result==='Breakeven').length,Open:rows.filter(t=>t.result==='Open').length,'1:1':rows.filter(t=>t.r1).length,'1:2':rows.filter(t=>t.r2).length,'1:3':rows.filter(t=>t.r3).length}; }
