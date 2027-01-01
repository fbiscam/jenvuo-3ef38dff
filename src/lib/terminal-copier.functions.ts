import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { copierUsageDays, copierDateRange } from './copier-usage';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const getCopierTrades = createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
.inputValidator((d:unknown)=>z.object({page:z.number().int().min(0).max(100000).default(0),days:z.number().optional().transform(copierUsageDays),from:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),to:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),account:z.string().regex(/^\d{3,15}$/).optional()}).parse(d))
.handler(async({context,data})=>{
 let query=context.supabase.from('mt5_copier_trades').select('id,mt5_account,ticket,signal_id,symbol,side,status,volume,entry,exit,profit,commission,swap,occurred_at,updated_at',{count:'exact'}).eq('user_id',context.userId);
 const window=copierDateRange(data.days,data.from,data.to);
 query=query.or(`status.eq.open,and(status.eq.closed,occurred_at.gte.${window.start},occurred_at.lt.${window.end})`);
 if(data.account)query=query.eq('mt5_account',data.account);
 const [rows,totals]=await Promise.all([query.order('occurred_at',{ascending:false}).order('id').range(data.page*50,data.page*50+49),context.supabase.rpc('copier_usage_range',{_start:window.start,_end:window.end,...(data.account?{_account:data.account}:{})})]);
 if(rows.error)throw new Error('Could not load broker-reported trades.');
 if(totals.error)throw new Error('Could not load trade totals.');
 return {rows:rows.data,count:rows.count??0,totals:z.object({net:z.number(),closed_deals:z.number(),open_positions:z.number(),floating:z.number(),min_day:z.string().nullable(),accounts:z.array(z.string()),daily:z.array(z.object({day:z.string(),net:z.number(),deals:z.number()}))}).parse(totals.data)};
});
