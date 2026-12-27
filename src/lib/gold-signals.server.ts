import { computeSmcOverlay } from './chart/smc-overlay';
import { signalDays, signalRow, type GoldSignal, type GoldSignalSnapshot } from './gold-signals';
export async function readGoldSignals(): Promise<GoldSignalSnapshot> {
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const now=Date.now(),days=signalDays(now);
 const cached=await db.from('gold_signal_snapshots').select('data,updated_at').eq('key','xauusd-30m').maybeSingle();
 const previous=cached.data?.data as unknown as GoldSignalSnapshot|undefined;
 if(previous?.days?.[0]===days[0]&&now-Date.parse(cached.data!.updated_at)<300000)return previous;
 try {
  const {loadTerminalChart}=await import('./gold-analysis.functions');
  const {isMarketClosed}=await import('./signals/qualification');
  const payload=await loadTerminalChart('30m','XAUUSD');
  const closed=payload.bars.filter(b=>(b.time+1800)*1000<=now&&!isMarketClosed(new Date(b.time*1000))).sort((a,b)=>a.time-b.time);
  if(!closed.length)throw new Error('No candles');
  const since=Date.parse(days[days.length-1]+'T00:00:00Z');
  const found=new Map<string,GoldSignal>();
  // Replay bounded CLOSED prefixes. A later pivot cannot retrospectively create an earlier entry.
  for(let i=10;i<closed.length;i++){
   const last=closed[i]!;if((last.time+1800)*1000<since)continue;
   const prefix=closed.slice(Math.max(0,i+1-400),i+1);
   const overlay=computeSmcOverlay(prefix,last.close,null,{useVolume:false,strict30m:true,includeTradeHistory:true});
   for(const trade of overlay.confirmationTrades??[]){
    if(trade.entryT+1800000<since)continue;
    const strategies=[...(overlay.priceAction?.[trade.t]?['Price action']:[]),...(overlay.swingSweeps?.[trade.t]?['Sweep']:[])];
    if(!strategies.length)continue;
    const row=signalRow(trade,strategies,prefix.map(b=>({t:b.time*1000,o:b.open,h:b.high,l:b.low,c:b.close})));
    const prior=found.get(row.id);if(!prior||prior.result==='Open')found.set(row.id,row);
   }
  }
  const snapshot:GoldSignalSnapshot={days,trades:[...found.values()].filter(t=>days.includes(t.entryAt.slice(0,10))).sort((a,b)=>b.entryAt.localeCompare(a.entryAt)),provider:payload.provider,coverageStart:new Date(closed[0]!.time*1000).toISOString(),updatedAt:new Date(now).toISOString()};
  const saved=await db.from('gold_signal_snapshots').upsert({key:'xauusd-30m',data:JSON.parse(JSON.stringify(snapshot)),updated_at:snapshot.updatedAt});
  if(saved.error)throw new Error('Snapshot not saved');return snapshot;
 }catch(error){console.error('[gold-signals] Snapshot unavailable',error);return {...(previous??{days,trades:[],updatedAt:'',provider:'',coverageStart:null}),days,error:'Candle history is unavailable. Results are not verified; try refreshing.'};}
}
