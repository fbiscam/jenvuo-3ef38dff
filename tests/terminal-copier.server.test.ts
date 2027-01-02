/// <reference types="bun" />
import { it,expect,mock } from 'bun:test';
const id='94000000-0000-4000-8000-000000000001',uid='eed01a1b-eb38-4c81-9ecd-e72bcd27386a';
// Wednesday 21:00 PKT, outside daily/session pauses.
const now=Date.parse('2027-01-06T16:00:00Z'),entryT=now-1800000;
const realNow=Date.now;Date.now=()=>now;
const signal={trade:{t:entryT,entryT,side:'BUY',entry:100,sl:90},strategies:[]};
let expired=false,locked=false,missing=false,stale=false,globalClose=false,seenAccount='';const claimed=new Set<string>();
const settings={balance_unit:2500,lot_per_unit:.05,risk_per_unit:50,entry_checks:2,exit_checks:2,entry_window_seconds:120,eve_pause:false,eve_start_minute:1260,eve_end_minute:180};
const db={rpc:async(name:string)=>({error:null,data:name==='bind_terminal_receiver'?(expired?null:{id,user_id:uid,account:'12345678'}):false}),from:(table:string)=>{const q:any={select:()=>q,eq:(key:string,value:string)=>{if(table==='copier_daily_guard'&&key==='mt5_account')seenAccount=value;return q;},single:async()=>({error:null,data:table==='copier_remote_settings'?{settings}:table==='bot_remote_settings'?{admin_halt:false,close_positions:globalClose}:{data:{signal,structure:signal,entryAllowed:true,observedAt:now,news:[]},updated_at:new Date(now).toISOString()}}),maybeSingle:async()=>({error:null,data:table==='copier_daily_guard'?(missing?null:{start_balance:2500,equity:locked?2380:2500,locked,updated_at:new Date(now-(stale?90001:0)).toISOString()}):null}),insert:async(row:{signal_id:string})=>{const duplicate=claimed.has(row.signal_id);claimed.add(row.signal_id);return {error:duplicate?{code:'23505'}:null};}};return q;}};
mock.module('@/integrations/supabase/client.server',()=>({supabaseAdmin:db}));
const {receiverCaller,receiverClaim,receiverInput,receiverState}=await import('../src/lib/terminal-copier.server');
const input={license_key:'JENV-TEST-TEST-TEST-ABCD',ip:'198.18.0.1',mt5_account:'12345678',symbol:'XAUUSD',timeframe:30,protocol:2};
const headers=new Headers({'cf-connecting-ip':input.ip});
it('private receiver validates shape, real IP, chart and current license before access',async()=>{
 expect(receiverInput.safeParse({...input,license_key:'bad'}).success).toBe(false);
 await expect(receiverCaller(input,new Headers({'cf-connecting-ip':'198.18.0.9'}))).rejects.toThrow('License not valid');
 await expect(receiverCaller({...input,timeframe:60},headers)).rejects.toThrow('Use XAUUSD M30 only');
 expired=true;await expect(receiverCaller(input,headers)).rejects.toThrow('License not valid');expired=false;
 expect((await receiverCaller(input,headers)).lic.id).toBe(id);
});
it('only the current fresh entry is claimable and an entry is claimed once',async()=>{
 const current={...input,signal_id:String(entryT/1000)};
 expect(await receiverClaim({...current,signal_id:'1'},headers)).toEqual({valid:true,claimed:false});
 expect(await receiverClaim(current,headers)).toEqual({valid:true,claimed:true});
 expect(await receiverClaim(current,headers)).toEqual({valid:true,claimed:false});
 expect(seenAccount).toBe('12345678');
});
it('daily breach closes EA exposure and denies claims; missing/stale accounting denies entries',async()=>{
 locked=true;const state=await receiverState(id,2,'12345678');expect(state).toMatchObject({entry_allowed:false,close_positions:true,daily_locked:true,daily_limit:120});
 expect(await receiverClaim({...input,signal_id:String(entryT/1000)},headers)).toEqual({valid:true,claimed:false});locked=false;
 missing=true;expect((await receiverState(id,2,'12345678')).entry_allowed).toBe(false);missing=false;
 stale=true;expect((await receiverState(id,2,'12345678')).entry_allowed).toBe(false);stale=false;
 expect((await receiverState(id,2,'12345678')).entry_allowed).toBe(true);
});
it('emergency close remains available even without daily reports',async()=>{
 globalClose=true;missing=true;expect(await receiverState(id,2,'12345678')).toMatchObject({entry_allowed:false,close_positions:true});globalClose=false;missing=false;
 Date.now=realNow;
});
