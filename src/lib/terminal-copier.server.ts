import { z } from 'zod';
import { normalizeIp, requestIp, LICENSE_KEY_RE } from './mt5-licenses';
import { copierChartAllowed, copierWire, retainCopierSignal } from './terminal-copier';
import { advanceIssuedSignal, type IssuedSignal } from './chart/issued-signal';
import { computeSmcOverlay } from './chart/smc-overlay';
import { advanceCopierStructure } from './copier-structure';
import { copierSettingsSchema, copierEvePause } from './copier-settings';
import { terminalEntryAllowed } from './terminal-entry-email';
import { copierDailyLoss } from './copier-daily-loss';

export const receiverInput = z.object({ license_key: z.string().regex(LICENSE_KEY_RE), ip: z.string().max(45), mt5_account: z.string().regex(/^\d{3,15}$/), symbol: z.string().max(20), timeframe: z.number().int(), protocol:z.number().int().optional() });
export async function receiverCaller(input: z.infer<typeof receiverInput>, headers: Headers) {
  if (!copierChartAllowed(input.symbol, input.timeframe)) throw new Error('Use XAUUSD M30 only');
  const ip = requestIp(headers);
  if (!ip || ip !== normalizeIp(input.ip)) throw new Error('License not valid');
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const bound = await db.rpc('bind_terminal_receiver', { _key: input.license_key, _ip: ip, _account: input.mt5_account });
  if (bound.error) throw new Error('License check unavailable');
  const lic = z.object({ id: z.string().uuid(), user_id: z.string().uuid(), account: z.string() }).safeParse(bound.data);
  if (!lic.success) throw new Error('License not valid');
  return { db, lic: lic.data };
}

type Snapshot = { signal: IssuedSignal | null; entryAllowed: boolean; observedAt: number; structure?: IssuedSignal | null; structuralExit?: IssuedSignal | null; news?: {country:string;impact:string;date:string}[] };
export async function receiverState(licenseId?:string,protocol=1,account?:string) {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const [remote,global,individual]=await Promise.all([db.from('copier_remote_settings').select('settings').eq('id',1).single(),db.from('bot_remote_settings').select('admin_halt,close_positions').eq('id',1).single(),licenseId?db.from('bot_license_controls').select('admin_halt,close_positions').eq('license_id',licenseId).maybeSingle():Promise.resolve({data:null,error:null})]);
  if(remote.error||global.error||individual.error)throw new Error('Bot controls unavailable');
  const settings=copierSettingsSchema.parse(remote.data.settings);
  const emergency=!!global.data.close_positions||!!individual.data?.close_positions;
  const halt=emergency||!!global.data.admin_halt||!!individual.data?.admin_halt;
  if(emergency)return {...copierWire(null,Date.now(),false),valid:true,server_time:Math.floor(Date.now()/1000),observed_at:Date.now(),protocol:2,admin_halt:true,close_positions:true,exit_signal_id:'',exit_now:false,exit_reason:'',balance_unit:settings.balance_unit,lot_per_unit:settings.lot_per_unit,risk_per_unit:settings.risk_per_unit,entry_checks:settings.entry_checks,exit_checks:settings.exit_checks,entry_window_seconds:settings.entry_window_seconds,session_paused:false,symbol:'XAUUSD',timeframe:30};
  const daily = licenseId && account ? await db.from('copier_daily_guard').select('start_balance,equity,locked,updated_at').eq('license_id',licenseId).eq('mt5_account',account).eq('day',new Date().toISOString().slice(0,10)).maybeSingle() : {data:null,error:null};
  if(daily.error)throw new Error('Daily guard unavailable');
  const guard=daily.data?copierDailyLoss(Number(daily.data.start_balance),Number(daily.data.equity),daily.data.locked):null;
  const dailyReady=!!guard?.ready && !!daily.data && Date.now()-Date.parse(daily.data.updated_at)<90000;
  if(guard?.locked)return {...copierWire(null,Date.now(),false),valid:true,server_time:Math.floor(Date.now()/1000),observed_at:Date.now(),protocol:2,admin_halt:true,close_positions:true,daily_locked:true,daily_limit:guard.limit,exit_signal_id:'',exit_now:false,exit_reason:'Daily loss limit',balance_unit:settings.balance_unit,lot_per_unit:settings.lot_per_unit,risk_per_unit:settings.risk_per_unit,entry_checks:settings.entry_checks,exit_checks:settings.exit_checks,entry_window_seconds:settings.entry_window_seconds,session_paused:false,symbol:'XAUUSD',timeframe:30};
  const current = await db.from('terminal_copier_snapshot').select('data,updated_at').eq('key','gold-m30-v1').single();
  if (current.error) throw new Error('Terminal state unavailable');
  let snapshot = current.data.data as unknown as Snapshot | null;
  const lease = crypto.randomUUID();
  const claimed = await db.rpc('claim_terminal_copier_snapshot', { _lease: lease });
  if (claimed.error) throw new Error('Terminal state unavailable');
  if (claimed.data) {
    try {
      const { loadTerminalChart } = await import('./gold-analysis.functions');
      const { loadCalendar } = await import('./news-calendar.server');
      const { isMarketClosed } = await import('./signals/qualification');
      const [payload, events] = await Promise.all([loadTerminalChart('30m','XAUUSD'), loadCalendar(true).catch(()=>null)]);
      const now = Date.now();
      const bars = payload.bars.filter(b=>!isMarketClosed(new Date(b.time*1000)));
      const closed = bars.filter(b=>(b.time+1800)*1000<=now);
      const forming = bars.filter(b=>b.time*1000<=now && (b.time+1800)*1000>now).at(-1) ?? null;
      const candles = closed.map(b=>({t:b.time*1000,o:b.open,h:b.high,l:b.low,c:b.close}));
      const live = forming ? {t:forming.time*1000,o:forming.open,h:forming.high,l:forming.low,c:forming.close} : null;
      const overlay = computeSmcOverlay(closed,forming?.close ?? closed.at(-1)?.close ?? 0,forming,{useVolume:false,strict30m:true,includeTradeHistory:true,signalAsset:'XAUUSD',intervalSeconds:1800,decisionTime:now,stepTrailing:true});
      const old = snapshot?.signal ? advanceIssuedSignal(snapshot.signal,candles,live) : null;
      const candidate = overlay.swingBreak ? {trade:overlay.swingBreak,strategies:[]} : null;
      const signal = retainCopierSignal(old,candidate);
      const structural=advanceCopierStructure(snapshot?.structure??null,candidate,candles);
      // Feed must be current. A missing calendar fails closed for entry only.
      const latest = bars.at(-1);
      const fresh = !!latest && now-(latest.time+1800)*1000<60000 && !isMarketClosed(new Date(now));
      snapshot = {signal, structure:structural.signal,structuralExit:structural.exited??snapshot?.structuralExit??null, observedAt:now, entryAllowed: fresh && !!signal && terminalEntryAllowed(signal.trade,now,events), ...(events?{news:events.filter(e=>e.country==='USD'&&e.impact.toLowerCase()==='high').map(e=>({country:e.country,impact:e.impact,date:e.date}))}:{})};
      const saved = await db.rpc('save_terminal_copier_snapshot',{_lease:lease,_data:snapshot as any});
      if (saved.error || !saved.data) throw new Error('Terminal state changed; retry');
    } catch (error) {
      await db.from('terminal_copier_snapshot').update({lease_until:null,lease_id:null}).eq('key','gold-m30-v1').eq('lease_id',lease);
      throw error;
    }
  }
  if (!snapshot || Date.now()-snapshot.observedAt>5000) throw new Error('Terminal state refreshing');
  const {scheduledEntryPause,mondayOpenPause}=await import('./chart/entry-pause');
  const now=Date.now();
  const boundaryAllowed=dailyReady&&!halt&&!copierEvePause(now,settings)&&!scheduledEntryPause(now,'XAUUSD',1800)&&!mondayOpenPause(now,'XAUUSD')&&!snapshot.news?.some(e=>Math.abs(now-Date.parse(e.date))<=1800000);
  const trade=protocol===2?snapshot.structure?.trade:snapshot.signal?.trade;
  const wire=copierWire(trade??null,now,snapshot.entryAllowed&&boundaryAllowed,protocol===2?settings.entry_window_seconds:120);
  // Legacy binaries retain their existing wire. Updated protocol never treats feed stops as structural exits.
  return {...wire,valid:true,server_time:Math.floor(Date.now()/1000),observed_at:Math.floor(snapshot.observedAt),protocol:2,admin_halt:halt,close_positions:emergency,exit_signal_id:snapshot.structuralExit?String(snapshot.structuralExit.trade.entryT/1000):'',exit_now:!!snapshot.structuralExit,exit_reason:snapshot.structuralExit?.trade.exitReason??'',balance_unit:settings.balance_unit,lot_per_unit:settings.lot_per_unit,risk_per_unit:settings.risk_per_unit,entry_checks:settings.entry_checks,exit_checks:settings.exit_checks,entry_window_seconds:settings.entry_window_seconds,session_paused:copierEvePause(now,settings),symbol:'XAUUSD',timeframe:30};
}

const tradeInput = z.object({ticket:z.string().regex(/^\d{1,20}$/),signal_id:z.string().regex(/^\d{1,15}$/),side:z.enum(['BUY','SELL']),status:z.enum(['open','closed']),volume:z.number().positive().max(10000),entry:z.number().positive(),exit:z.number().nonnegative().nullable(),profit:z.number().finite(),commission:z.number().finite(),swap:z.number().finite(),occurred_at:z.string().datetime()});
export const receiverReportInput = receiverInput.extend({balance:z.number().positive().max(1e12),equity:z.number().finite(),today_profit:z.number().finite(),daily_start_balance:z.number().positive().max(1e12).optional(),daily_locked:z.boolean().optional(),open_trades:z.number().int().nonnegative().max(100),open_lots:z.number().nonnegative().max(10000),trades_today:z.number().int().nonnegative().max(100000),event:z.enum(['start','stop','tick']),reason:z.string().max(20).optional(),trades:z.array(tradeInput).max(50)});
export async function receiverReport(data: z.infer<typeof receiverReportInput>,headers: Headers) {
  const {db,lic} = await receiverCaller(data,headers);
  const now = new Date().toISOString();
  const last = await db.from('mt5_bot_sessions').select('id,last_seen_at,ended_at').eq('license_id',lic.id).order('started_at',{ascending:false}).limit(1).maybeSingle();
  if (last.error) throw new Error('Report unavailable');
  const { sessionStep } = await import('./mt5-licenses');
  if (sessionStep(last.data,Date.now(),data.event)==='new') {
    if(last.data&&!last.data.ended_at){const end=await db.from('mt5_bot_sessions').update({ended_at:last.data.last_seen_at,end_reason:'lost'}).eq('id',last.data.id);if(end.error)throw new Error('Report unavailable');}
    const r=await db.from('mt5_bot_sessions').insert({license_id:lic.id,user_id:lic.user_id,mt5_account:lic.account,started_at:now,last_seen_at:now,ended_at:data.event==='stop'?now:null,end_reason:data.event==='stop'?data.reason??'remove':null});if(r.error)throw new Error('Report unavailable');
  } else if(last.data) {
    const r=await db.from('mt5_bot_sessions').update({last_seen_at:now,...(data.event==='stop'?{ended_at:now,end_reason:data.reason??'remove'}:{})}).eq('id',last.data.id);if(r.error)throw new Error('Report unavailable');
  }
  if(data.event==='stop')return {valid:true,recorded:true};
  // New receiver sends account-wide UTC opening capital; old EX5 reports provide only a fallback.
  const daily=await db.rpc('record_copier_daily_guard',{_license:lic.id,_account:lic.account,_start:data.daily_start_balance??Math.max(.01,data.balance-data.today_profit),_equity:data.equity,_locked:data.daily_locked??false});
  if(daily.error)throw new Error('Daily guard unavailable');
  const r=await db.from('mt5_bot_reports').upsert({license_id:lic.id,user_id:lic.user_id,day:now.slice(0,10),mt5_account:lic.account,symbol:data.symbol,balance:data.balance,equity:data.equity,today_profit:data.today_profit,trades_today:data.trades_today,open_trades:data.open_trades,open_lots:data.open_lots,target_hit:false,updated_at:now},{onConflict:'license_id,day'});if(r.error)throw new Error('Report unavailable');
  // Open rows are a replaceable account snapshot; closed deals are idempotent and retained.
  const cleared=await db.from('mt5_copier_trades').delete().eq('license_id',lic.id).eq('status','open');if(cleared.error)throw new Error('Report unavailable');
  if(data.trades.length){const t=await db.from('mt5_copier_trades').upsert(data.trades.map(t=>({...t,license_id:lic.id,user_id:lic.user_id,mt5_account:lic.account,symbol:data.symbol,updated_at:now})),{onConflict:'license_id,ticket,status'});if(t.error)throw new Error('Report unavailable');}
  return {valid:true,recorded:true};
}

export const receiverClaimInput=receiverInput.extend({signal_id:z.string().regex(/^\d{1,15}$/)});
export async function receiverClaim(data:z.infer<typeof receiverClaimInput>,headers:Headers){
 const {db,lic}=await receiverCaller(data,headers);
 const state=await receiverState(lic.id,data.protocol,lic.account);
 if(!state.entry_allowed||state.state!=='open'||state.signal_id!==data.signal_id)return {valid:true,claimed:false};
 const claim=await db.from('mt5_copier_claims').insert({license_id:lic.id,signal_id:data.signal_id});
 if(claim.error&&claim.error.code!=='23505')throw new Error('Order claim unavailable');
 return {valid:true,claimed:!claim.error};
}
