import type { SwingEntryTrade, SwingHistoryBar } from './chart/swing-entry-history';
export type GoldSignal = { id: string; strategies: string[]; side: 'BUY'|'SELL'; entryAt: string; entry: number; sl: number; currentSl: number; tp1: number; tp2: number; tp3: number; breakevenAt: string|null; exitAt: string|null; exit: number|null; result: 'Win'|'Loss'|'Breakeven'|'Open'; r1: boolean; r2: boolean; r3: boolean };
export type GoldSignalSnapshot = { days: string[]; trades: GoldSignal[]; updatedAt: string; provider: string; coverageStart: string|null; error?: string };
export function signalDays(now: number): string[] { const date=new Date(now);date.setUTCHours(0,0,0,0);const days=[date.toISOString().slice(0,10)];while(days.length<4){date.setUTCDate(date.getUTCDate()-1);if(date.getUTCDay()!==0&&date.getUTCDay()!==6)days.push(date.toISOString().slice(0,10));}return days; }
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
