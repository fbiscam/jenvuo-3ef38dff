/// <reference types="bun" />
import { it,expect,mock } from 'bun:test';
const id='94000000-0000-4000-8000-000000000001',uid='eed01a1b-eb38-4c81-9ecd-e72bcd27386a';
const now=Date.now(),entryT=Math.floor((now-1800000)/1000)*1000;
const signal={trade:{t:entryT,entryT,side:'BUY',entry:100,sl:90},strategies:[]};
let expired=false;const claimed=new Set<string>();
const db={rpc:async(name:string)=>({error:null,data:name==='bind_terminal_receiver'?(expired?null:{id,user_id:uid,account:'12345678'}):false}),from:(table:string)=>{const q:any={select:()=>q,eq:()=>q,single:async()=>({error:null,data:{data:{signal,entryAllowed:true,observedAt:now},updated_at:new Date(now).toISOString()}}),insert:async(row:{signal_id:string})=>{const duplicate=claimed.has(row.signal_id);claimed.add(row.signal_id);return {error:duplicate?{code:'23505'}:null};}};return q;}};
mock.module('@/integrations/supabase/client.server',()=>({supabaseAdmin:db}));
const {receiverCaller,receiverClaim,receiverInput}=await import('../src/lib/terminal-copier.server');
const input={license_key:'JENV-TEST-TEST-TEST-ABCD',ip:'198.18.0.1',mt5_account:'12345678',symbol:'XAUUSD',timeframe:30};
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
});
