import { computeSmcOverlay } from './chart/smc-overlay';
import { GOLD_SIGNAL_REPLAY_OPTIONS, signalDays, signalRow, signalWindowStart, signalResultsStart, type GoldSignal, type GoldSignalSnapshot } from './gold-signals';
import { advanceIssuedSignal, type IssuedSignal } from './chart/issued-signal';
export const GOLD_RULE_VERSION='current-2026-12-29';
const KEY='xauusd-30m-'+GOLD_RULE_VERSION,BAR=1800000,WARMUP=150,MAX_BARS=350,PAGE=500;
type Meta={updatedAt:string;provider:string;coverageStart:string|null;cursor?:number;caughtUp?:boolean};
type Db=typeof import('@/integrations/supabase/client.server')['supabaseAdmin'];
/** Page view: only the last three months leave the server. Older rows stay archived. */
async function archived(db:Db,minDay:string,original=false):Promise<GoldSignal[]>{
 const rows:GoldSignal[]=[];
 for(let from=0;;from+=PAGE){
  const query=db.from('gold_signal_trades').select('data');
  const versioned=original?query.not('id','like',GOLD_RULE_VERSION+'-%'):query.like('id',GOLD_RULE_VERSION+'-%');
  const page=await versioned.gte('entry_at',minDay+'T00:00:00Z').order('entry_at',{ascending:false}).order('id').range(from,from+PAGE-1);
  if(page.error)throw new Error('Archive not readable');
  rows.push(...page.data.map(r=>r.data as unknown as GoldSignal));
  if(page.data.length<PAGE)return rows;
 }
}
export async function readGoldSignals(): Promise<GoldSignalSnapshot> {
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const now=Date.now(),days=signalDays(now,10),minDay=signalResultsStart(signalWindowStart(now)),maxDay=days[0]!;
 const failed='Candle history is unavailable. Results are not verified; try refreshing.';
 try {
  const [cached,trades,originalTrades]=await Promise.all([
   db.from('gold_signal_snapshots').select('data,updated_at').eq('key',KEY).maybeSingle(),
   archived(db,minDay), archived(db,minDay,true),
  ]);
  const meta=(cached.data?.data??{}) as unknown as Partial<Meta>;
  const base={days,minDay,maxDay,updatedAt:meta.updatedAt??'',provider:meta.provider??'',coverageStart:meta.coverageStart??null};
  if(meta.cursor===undefined)return refreshGoldSignals();
  const fresh=meta.caughtUp===true&&!!cached.data&&now-Date.parse(cached.data.updated_at)<300000;
  return {...base,trades,originalTrades,stale:!fresh};
 }catch(error){
  console.error('[gold-signals] Archive unavailable',error);
  return {days,minDay,maxDay,updatedAt:'',provider:'',coverageStart:null,trades:[],error:failed};
 }
}
export async function refreshGoldSignals(): Promise<GoldSignalSnapshot> {
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const now=Date.now(),days=signalDays(now,10),minDay=signalResultsStart(signalWindowStart(now)),maxDay=days[0]!;
 const cached=await db.from('gold_signal_snapshots').select('data,updated_at').eq('key',KEY).maybeSingle();
 const meta=(cached.data?.data??{}) as unknown as Partial<Meta>;
 const base={days,minDay,maxDay,updatedAt:meta.updatedAt??'',provider:meta.provider??'',coverageStart:meta.coverageStart??null};
 const failed='Candle history is unavailable. Results are not verified; try refreshing.';
 let caughtUpResult=meta.caughtUp===true;
 const fresh=meta.cursor!==undefined&&meta.caughtUp===true&&cached.data&&now-Date.parse(cached.data.updated_at)<300000;
 if(!fresh)try {
  const {loadTerminalChart}=await import('./gold-analysis.functions');
  const {isMarketClosed}=await import('./signals/qualification');
  const payload=await loadTerminalChart('30m','XAUUSD');
  const closed=payload.bars.filter(b=>(b.time+1800)*1000<=now&&!isMarketClosed(new Date(b.time*1000))).sort((a,b)=>a.time-b.time);
  if(!closed.length)throw new Error('No candles');
  const open=await db.from('gold_signal_trades').select('id,data').eq('result','Open').like('id',GOLD_RULE_VERSION+'-%').limit(100);
  if(open.error)throw new Error('Archive not readable');
  const cursor=meta.cursor??0;
  const found=new Map<string,GoldSignal>(),issued=new Map<string,IssuedSignal>();let done=0,last=cursor,caughtUp=true;
  for(const item of open.data){
   const row=item.data as unknown as GoldSignal,entryT=Date.parse(row.entryAt)-BAR;
   // Reconstruct from the original immutable entry/SL; never start earlier candles with a later armed stop.
   issued.set(item.id,{trade:{t:entryT,entryT,side:row.side,entry:row.entry,sl:row.sl},strategies:row.strategies});
  }
  // Replay bounded CLOSED prefixes after the saved cursor. A later pivot cannot retrospectively create an earlier entry.
  for(let i=WARMUP;i<closed.length;i++){
   const bar=closed[i]!,closeMs=bar.time*1000+BAR;if(closeMs<=cursor)continue;
   if(done>=MAX_BARS){caughtUp=false;break;}
   done++;last=closeMs;
   const prefix=closed.slice(Math.max(0,i+1-400),i+1);
   const overlay=computeSmcOverlay(prefix,bar.close,null,{...GOLD_SIGNAL_REPLAY_OPTIONS,decisionTime:closeMs});
   const candles=prefix.map(b=>({t:b.time*1000,o:b.open,h:b.high,l:b.low,c:b.close}));
   // Settle issued entries even when their provisional pivot is no longer in the newest overlay.
   for(const [id,signal] of issued){
    const advanced=advanceIssuedSignal(signal,candles);
    issued.set(id,advanced);found.set(id,{...signalRow(advanced.trade,advanced.strategies,candles),id});
   }
   for(const trade of overlay.swingBreak?[overlay.swingBreak]:[]){
    const strategies=[...(overlay.priceAction?.[trade.t]?['Price action']:[]),...(overlay.swingSweeps?.[trade.t]?['Sweep']:[])];
    if(!strategies.length)continue;
    const row=signalRow(trade,strategies,candles);
    row.id=GOLD_RULE_VERSION+'-'+row.id;
    if(issued.has(row.id))continue;
    issued.set(row.id,{trade:{...trade},strategies,processedT:bar.time*1000});
    const prior=found.get(row.id);if(!prior||prior.result==='Open')found.set(row.id,row);
   }
  }
  // Never delete an issued entry merely because a provisional swing was invalidated.
  // Archive is append-only: a saved closed result is never rewritten, only Open rows can settle.
  const ids=[...found.keys()],settled=new Set<string>();
  for(let i=0;i<ids.length;i+=200){
   const have=await db.from('gold_signal_trades').select('id,result').in('id',ids.slice(i,i+200));
   if(have.error)throw new Error('Archive not readable');
   for(const r of have.data)if(r.result!=='Open')settled.add(r.id);
  }
  const write=[...found.values()].filter(t=>!settled.has(t.id)).map(t=>({id:t.id,entry_at:t.entryAt,result:t.result,data:JSON.parse(JSON.stringify(t)),updated_at:new Date(now).toISOString()}));
  for(let i=0;i<write.length;i+=200){const saved=await db.from('gold_signal_trades').upsert(write.slice(i,i+200));if(saved.error)throw new Error('Archive not saved');}
  const first=new Date((closed[WARMUP]??closed[0]!).time*1000+BAR).toISOString();
  const next:Meta={updatedAt:new Date(now).toISOString(),provider:payload.provider,coverageStart:meta.coverageStart&&meta.coverageStart<first?meta.coverageStart:first,cursor:last,caughtUp};
  const saved=await db.from('gold_signal_snapshots').upsert({key:KEY,data:JSON.parse(JSON.stringify(next)),updated_at:next.updatedAt});
  if(saved.error)throw new Error('Snapshot not saved');
  caughtUpResult=caughtUp;
  Object.assign(base,{updatedAt:next.updatedAt,provider:next.provider,coverageStart:next.coverageStart});
 }catch(error){
  console.error('[gold-signals] Refresh unavailable',error);
  try{return {...base,trades:await archived(db,minDay),error:failed};}catch{return {...base,trades:[],error:failed};}
 }
 try{return {...base,trades:await archived(db,minDay),originalTrades:await archived(db,minDay,true),stale:!caughtUpResult};}catch(error){console.error('[gold-signals] Archive unavailable',error);return {...base,trades:[],stale:false,error:failed};}
}
