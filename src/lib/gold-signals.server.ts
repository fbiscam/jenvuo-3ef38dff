import { computeSmcOverlay } from './chart/smc-overlay';
import { signalDays, signalRow, signalWindowStart, signalResultsStart, type GoldSignal, type GoldSignalSnapshot } from './gold-signals';
const KEY='xauusd-30m',BAR=1800000,WARMUP=150,MAX_BARS=350,PAGE=500;
type Meta={updatedAt:string;provider:string;coverageStart:string|null;cursor?:number;caughtUp?:boolean};
type Db=typeof import('@/integrations/supabase/client.server')['supabaseAdmin'];
/** Page view: only the last three months leave the server. Older rows stay archived. */
async function archived(db:Db,minDay:string):Promise<GoldSignal[]>{
 const rows:GoldSignal[]=[];
 for(let from=0;;from+=PAGE){
  const page=await db.from('gold_signal_trades').select('data').gte('entry_at',minDay+'T00:00:00Z').order('entry_at',{ascending:false}).order('id').range(from,from+PAGE-1);
  if(page.error)throw new Error('Archive not readable');
  rows.push(...page.data.map(r=>r.data as unknown as GoldSignal));
  if(page.data.length<PAGE)return rows;
 }
}
export async function readGoldSignals(): Promise<GoldSignalSnapshot> {
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const now=Date.now(),days=signalDays(now),minDay=signalResultsStart(signalWindowStart(now)),maxDay=days[0]!;
 const failed='Candle history is unavailable. Results are not verified; try refreshing.';
 try {
  const [cached,trades]=await Promise.all([
   db.from('gold_signal_snapshots').select('data,updated_at').eq('key',KEY).maybeSingle(),
   archived(db,minDay),
  ]);
  const meta=(cached.data?.data??{}) as unknown as Partial<Meta>;
  const base={days,minDay,maxDay,updatedAt:meta.updatedAt??'',provider:meta.provider??'',coverageStart:meta.coverageStart??null};
  if(meta.cursor===undefined)return refreshGoldSignals();
  const fresh=meta.caughtUp===true&&!!cached.data&&now-Date.parse(cached.data.updated_at)<300000;
  return {...base,trades,stale:!fresh};
 }catch(error){
  console.error('[gold-signals] Archive unavailable',error);
  return {days,minDay,maxDay,updatedAt:'',provider:'',coverageStart:null,trades:[],error:failed};
 }
}
export async function refreshGoldSignals(): Promise<GoldSignalSnapshot> {
 const {supabaseAdmin:db}=await import('@/integrations/supabase/client.server');
 const now=Date.now(),days=signalDays(now),minDay=signalResultsStart(signalWindowStart(now)),maxDay=days[0]!;
 const cached=await db.from('gold_signal_snapshots').select('data,updated_at').eq('key',KEY).maybeSingle();
 const meta=(cached.data?.data??{}) as unknown as Partial<Meta>;
 const base={days,minDay,maxDay,updatedAt:meta.updatedAt??'',provider:meta.provider??'',coverageStart:meta.coverageStart??null};
 const failed='Candle history is unavailable. Results are not verified; try refreshing.';
 const fresh=meta.cursor!==undefined&&meta.caughtUp===true&&cached.data&&now-Date.parse(cached.data.updated_at)<300000;
 if(!fresh)try {
  const {loadTerminalChart}=await import('./gold-analysis.functions');
  const {isMarketClosed}=await import('./signals/qualification');
  const payload=await loadTerminalChart('30m','XAUUSD');
  const closed=payload.bars.filter(b=>(b.time+1800)*1000<=now&&!isMarketClosed(new Date(b.time*1000))).sort((a,b)=>a.time-b.time);
  if(!closed.length)throw new Error('No candles');
  const open=await db.from('gold_signal_trades').select('id').eq('result','Open').limit(100);
  if(open.error)throw new Error('Archive not readable');
  const cursor=meta.cursor??0;
  const found=new Map<string,GoldSignal>();let done=0,last=cursor,caughtUp=true;let finalIds=new Set<string>(),finalStart=Infinity;
  // Replay bounded CLOSED prefixes after the saved cursor. A later pivot cannot retrospectively create an earlier entry.
  for(let i=WARMUP;i<closed.length;i++){
   const bar=closed[i]!,closeMs=bar.time*1000+BAR;if(closeMs<=cursor)continue;
   if(done>=MAX_BARS){caughtUp=false;break;}
   done++;last=closeMs;
   const prefix=closed.slice(Math.max(0,i+1-400),i+1);
   const overlay=computeSmcOverlay(prefix,bar.close,null,{useVolume:false,strict30m:true,includeTradeHistory:true});
   finalIds=new Set((overlay.confirmationTrades??[]).map(t=>`${t.entryT}-${t.side}`));finalStart=prefix[0]!.time*1000;
   for(const trade of overlay.confirmationTrades??[]){
    const strategies=[...(overlay.priceAction?.[trade.t]?['Price action']:[]),...(overlay.swingSweeps?.[trade.t]?['Sweep']:[])];
    if(!strategies.length)continue;
    const row=signalRow(trade,strategies,prefix.map(b=>({t:b.time*1000,o:b.open,h:b.high,l:b.low,c:b.close})));
    const prior=found.get(row.id);if(!prior||prior.result==='Open')found.set(row.id,row);
   }
  }
  // An entry the newest closed history no longer contains was withdrawn before any outcome: it has no result to report.
  const withdrawn=[...new Set([...open.data.map(r=>r.id),...[...found.values()].filter(t=>t.result==='Open').map(t=>t.id)])].filter(id=>!finalIds.has(id)&&Number.parseInt(id,10)>=finalStart&&(found.get(id)?.result??'Open')==='Open');
  for(const id of withdrawn)found.delete(id);
  if(withdrawn.length){const gone=await db.from('gold_signal_trades').delete().in('id',withdrawn).eq('result','Open');if(gone.error)throw new Error('Archive not saved');}
  // Archive is append-only: a saved closed result is never rewritten, only Open rows can settle.
  const ids=[...found.keys()],settled=new Set<string>();
  for(let i=0;i<ids.length;i+=200){
   const have=await db.from('gold_signal_trades').select('id,result').in('id',ids.slice(i,i+200));
   if(have.error)throw new Error('Archive not readable');
   for(const r of have.data)if(r.result!=='Open')settled.add(r.id);
  }
  const write=[...found.values()].filter(t=>!settled.has(t.id)).map(t=>({id:t.id,entry_at:t.entryAt,result:t.result,data:JSON.parse(JSON.stringify(t)),updated_at:new Date(now).toISOString()}));
  for(let i=0;i<write.length;i+=200){const saved=await db.from('gold_signal_trades').upsert(write.slice(i,i+200));if(saved.error)throw new Error('Archive not saved');}
  const first=new Date(closed[0]!.time*1000).toISOString();
  const next:Meta={updatedAt:new Date(now).toISOString(),provider:payload.provider,coverageStart:meta.coverageStart&&meta.coverageStart<first?meta.coverageStart:first,cursor:last,caughtUp};
  const saved=await db.from('gold_signal_snapshots').upsert({key:KEY,data:JSON.parse(JSON.stringify(next)),updated_at:next.updatedAt});
  if(saved.error)throw new Error('Snapshot not saved');
  Object.assign(base,{updatedAt:next.updatedAt,provider:next.provider,coverageStart:next.coverageStart});
 }catch(error){
  console.error('[gold-signals] Refresh unavailable',error);
  try{return {...base,trades:await archived(db,minDay),error:failed};}catch{return {...base,trades:[],error:failed};}
 }
 try{return {...base,trades:await archived(db,minDay),stale:false};}catch(error){console.error('[gold-signals] Archive unavailable',error);return {...base,trades:[],stale:false,error:failed};}
}
