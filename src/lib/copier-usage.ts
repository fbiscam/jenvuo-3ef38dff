export type CopierUsageDays=7|9|30|40;
export function copierUsageDays(value:unknown):CopierUsageDays {const n=Number(value);return n===9||n===30||n===40?n:7;}
export function copierUsageWindow(days:CopierUsageDays,now=Date.now()) {const day=new Date(now);day.setUTCHours(0,0,0,0);return {start:new Date(day.getTime()-(days-1)*86400000).toISOString(),end:new Date(day.getTime()+86400000).toISOString()};}
const validDay=(s:string|undefined):s is string=>!!s&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function copierDateRange(days:CopierUsageDays,from?:string,to?:string,now=Date.now()) {
 const window=copierUsageWindow(days,now),today=new Date(now).toISOString().slice(0,10);
 let first=validDay(from)?from:window.start.slice(0,10),last=validDay(to)?to:window.end.slice(0,10);
 if(!validDay(to))last=today;
 first=first>today?today:first;last=last>today?today:last;
 if(first>last)[first,last]=[last,first];
 return {from:first,to:last,start:first+'T00:00:00.000Z',end:new Date(Date.parse(last+'T00:00:00Z')+86400000).toISOString()};
}
export function copierPreviousMonth(now=Date.now()) {const end=new Date(now);end.setUTCHours(0,0,0,0);end.setUTCDate(0);const start=new Date(end);start.setUTCDate(1);return {from:start.toISOString().slice(0,10),to:end.toISOString().slice(0,10)};}
export function copierRangeHistory(rows:{day:string;net:number;deals:number}[],from:string,to:string) {
 const reports=new Map(rows.map(r=>[r.day.slice(0,10),r]));const start=Date.parse(from+'T00:00:00Z'),end=Date.parse(to+'T00:00:00Z');
 return Array.from({length:Math.max(0,Math.min(36600,Math.round((end-start)/86400000)+1))},(_,i)=>{const day=new Date(start+i*86400000).toISOString().slice(0,10),r=reports.get(day);return {day,net:r?.net??0,deals:r?.deals??0};});
}
export function copierProfitHistory(rows:{day:string;net:number;deals:number}[],now=Date.now()) {const range=copierDateRange(30,undefined,undefined,now);return copierRangeHistory(rows,range.from,range.to);}
