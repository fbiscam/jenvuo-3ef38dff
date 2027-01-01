import { z } from 'zod';
import { isVerifiedGoldHoliday } from './market-session';
export const copierSettingsSchema = z.object({
 balance_unit:z.number().min(100).max(1e9),lot_per_unit:z.number().min(.001).max(100),risk_per_unit:z.number().min(1).max(1e6),
 entry_checks:z.number().int().min(2).max(5),exit_checks:z.number().int().min(2).max(5),entry_window_seconds:z.number().int().min(10).max(300),
 eve_pause:z.boolean(),eve_start_minute:z.number().int().min(0).max(1439),eve_end_minute:z.number().int().min(0).max(1439),
}).strict();
export type CopierSettings=z.infer<typeof copierSettingsSchema>;
export const COPIER_DEFAULTS:CopierSettings={balance_unit:2500,lot_per_unit:.05,risk_per_unit:50,entry_checks:2,exit_checks:2,entry_window_seconds:300,eve_pause:true,eve_start_minute:1260,eve_end_minute:180};
/** Pakistan local-date anchor, including the next morning across year rollover. */
export function copierEvePause(now:number,settings:CopierSettings=COPIER_DEFAULTS):boolean {
 if(!settings.eve_pause||!Number.isFinite(now))return false;
 const local=new Date(now+5*3600000),minute=local.getUTCHours()*60+local.getUTCMinutes();
 const start=settings.eve_start_minute,end=settings.eve_end_minute;
 if(start===end)return false;
 const overnight=start>end;
 if(!(overnight?(minute>=start||minute<end):(minute>=start&&minute<end)))return false;
 const eve=new Date(local);eve.setUTCHours(0,0,0,0);
 if(overnight&&minute<end)eve.setUTCDate(eve.getUTCDate()-1);
 const next=new Date(eve);next.setUTCDate(next.getUTCDate()+1);
 return eve.getUTCDay()===5||isVerifiedGoldHoliday(next.toISOString().slice(0,10));
}
/** Broker-calculated USD loss for ONE lot. Never round up to broker minimum. */
export function copierRiskLot(balance:number,lossPerLot:number,minimum:number,step:number,maximum:number,settings:CopierSettings=COPIER_DEFAULTS):number {
 if(![balance,lossPerLot,minimum,step,maximum].every(Number.isFinite)||balance<=0||lossPerLot<=0||minimum<=0||step<=0||maximum<minimum)return 0;
 const base=balance/settings.balance_unit*settings.lot_per_unit,cap=balance/settings.balance_unit*settings.risk_per_unit;
 const lots=Math.floor((Math.min(base,cap/lossPerLot,maximum)+1e-10)/step)*step;
 return lots+1e-10<minimum?0:Number(lots.toFixed(8));
}
export type Confirmation={key:string;count:number;observed:number};
export function confirmCopierCommand(previous:Confirmation,key:string,observed:number,required:number):Confirmation {
 if(!key||observed<=0)return {key:'',count:0,observed:0};
 if(previous.key===key&&observed<=previous.observed)return previous;
 return {key,count:previous.key===key&&observed-previous.observed<=5000?Math.min(required,previous.count+1):1,observed};
}
