import {test,expect,mock} from 'bun:test';
const calls=[];let cleanupError=false;
mock.module('../integrations/supabase/auth-middleware',()=>({requireSupabaseAuth:{}}));
mock.module('@tanstack/react-start',()=>({createServerFn:()=>({middleware(){return this},handler(fn){return ()=>fn({context:{userId:'owner'}})}})}));
mock.module('../integrations/supabase/client.server',()=>({supabaseAdmin:{auth:{admin:{getUserById:async()=>({data:{user:{id:'owner',email:'owner@example.com',email_confirmed_at:'confirmed'}},error:null}),deleteUser:async id=>{calls.push(['delete-user',id]);return {error:null}}}},from:table=>({delete:()=>({eq:async(column,value)=>{calls.push([table,column,value]);return {error:cleanupError?Error('cleanup failed'):null}}})})}}));
const {deleteMyAccount}=await import('./delete-account.functions');
test('successful account deletion removes confirmed-email rows then caller credentials',async()=>{calls.length=0;cleanupError=false;expect(await deleteMyAccount()).toEqual({success:true});expect(calls.at(-1)).toEqual(['delete-user','owner']);expect(calls.slice(0,2)).toEqual([['custom_auth_otps','email','owner@example.com'],['signal_alert_subscribers','email','owner@example.com']]);});
test('cleanup failure is visible and never reports a deleted account',async()=>{calls.length=0;cleanupError=true;try{await expect(deleteMyAccount()).rejects.toThrow('Could not finish account cleanup');expect(calls.some(c=>c[0]==='delete-user')).toBe(false);}finally{cleanupError=false;}});
