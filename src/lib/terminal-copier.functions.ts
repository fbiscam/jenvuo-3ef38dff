import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const getCopierTrades = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
.inputValidator((d:unknown)=>z.object({page:z.number().int().min(0).max(100000).default(0),account:z.string().regex(/^\d{3,15}$/).optional()}).parse(d))
.handler(async({context,data})=>{
 let query=context.supabase.from('mt5_copier_trades').select('id,mt5_account,ticket,signal_id,symbol,side,status,volume,entry,exit,profit,commission,swap,occurred_at,updated_at',{count:'exact'}).eq('user_id',context.userId);
 if(data.account)query=query.eq('mt5_account',data.account);
 const rows=await query.order('occurred_at',{ascending:false}).order('id').range(data.page*50,data.page*50+49);
 if(rows.error)throw new Error('Could not load broker-reported trades.');
 const totals=await context.supabase.rpc('copier_trade_totals',data.account ? {_account:data.account} : {});
 if(totals.error)throw new Error('Could not load trade totals.');
 return {rows:rows.data,count:rows.count??0,totals:totals.data};
});
