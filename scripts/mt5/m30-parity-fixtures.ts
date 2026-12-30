import { confirmationTrade } from "../../src/lib/chart/confirmation-trade";
import { advanceBreakeven } from "../../src/lib/chart/breakeven";
import { readFileSync } from "node:fs";
import { computeSmcOverlay } from '../../src/lib/chart/smc-overlay';
import { alternateSwings, detectMarketStructureEvidence } from '../../src/lib/analysis/market-structure-evidence';
import { visibleLiveSwings } from '../../src/lib/chart/live-swings';
import { compute30mConfirmations } from '../../src/lib/chart/confirmation-30m';
import { isConfirmationEntrySpike } from '../../src/lib/chart/entry-spike';
let seed=39;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const fixtures=[];
const realPath=process.env['M30_CANDLE_FIXTURE'];
const realRows: Array<{t:string,o:string,h:string,l:string,c:string}>=realPath?JSON.parse(readFileSync(realPath,'utf8')):[];
const realBars=realRows.map(r=>({t:Number(r.t)*1000,o:Number(r.o),h:Number(r.h),l:Number(r.l),c:Number(r.c)})).sort((a,b)=>a.t-b.t);
const end=Date.parse('2026-12-30T09:00:00Z'),start=end-7*86400000;
const windows=realBars.map((b,i)=>({b,i})).filter(({b})=>b.t>=start&&b.t+1800000<=end).map(({i})=>realBars.slice(Math.max(0,i-399),i+1));
for(let f=0;f<(realPath?windows.length:60);f++){
  let price=3500;
  const bars=realPath?windows[f]!:Array.from({length:160+f*3},(_,i)=>{
    const o=price,drift=Math.sin(i/(5+f%9))*3+(random()-.5)*8;
    price=o+drift;
    return {t:(1796000000+i*1800)*1000,o,h:Math.max(o,price)+random()*7,l:Math.min(o,price)-random()*7,c:price};
  });
  const pivots=alternateSwings(detectMarketStructureEvidence(bars,10).pivots).map(p=>({...p}));
  let ph:number|null=null,pl:number|null=null;
  for(const p of pivots){if(p.kind==='high'){p.label=ph==null?'H':p.price>ph?'HH':'LH';ph=p.price;}else{p.label=pl==null?'L':p.price<pl?'LL':'HL';pl=p.price;}}
  const v=visibleLiveSwings(bars,null,10,pivots,undefined,true);
  const shown=[...v.confirmed,...v.live].sort((a,b)=>a.t-b.t);
  const usable=[...v.confirmed.filter(p=>p.label.length===2),...v.live];
  const conf=compute30mConfirmations(bars,true,usable);
  const anchors=[...conf.anchors.filter(a=>usable.some(p=>p.t===a.t&&p.kind===a.kind)),...v.evidence.anchors.filter(a=>usable.some(p=>p.t===a.t&&p.kind===a.kind)&&!conf.anchors.some(q=>q.t===a.t&&q.kind===a.kind))].sort((a,b)=>a.confirmedT-b.confirmedT);
  const overlay=computeSmcOverlay(bars.map(b=>({time:b.t/1000,open:b.o,high:b.h,low:b.l,close:b.c,volume:0})),bars.at(-1)!.c,null,{strict30m:true,stepTrailing:true,intervalSeconds:1800});
  const trade=overlay.swingBreak;
  const selected=trade?[bars.findIndex(b=>b.t===trade.t),bars.findIndex(b=>b.t===trade.entryT),trade.side==='BUY'?1:0]:[];
  const baseline=confirmationTrade(bars,anchors,shown,null,10,false);
  const baselineExit=baseline?[baseline.exitT===undefined?-1:bars.findIndex(b=>b.t===baseline.exitT),baseline.exit??0]:[];
  const trails=baseline?bars.slice(bars.findIndex(b=>b.t===baseline.entryT)+1).map(b=>{
    const buy=baseline.side==='BUY',quote=buy?b.h:b.l;
    const trial={t:baseline.t,entryT:baseline.entryT,side:baseline.side,entry:baseline.entry,sl:baseline.sl,initialSl:baseline.sl};
    advanceBreakeven(trial,{...b,l:buy?Math.max(baseline.entry,b.l):quote,h:buy?quote:Math.min(baseline.entry,b.h),o:quote,c:quote},false,true);
    return [quote,trial.sl];
  }):[];
  const levels=trade?[trade.entry,trade.initialSl??trade.sl]:[];
  fixtures.push({baselineExit,trails,levels,selected,bars,shown:shown.map(p=>[bars.findIndex(b=>b.t===p.t),p.kind==='high'?1:0,p.label==='HH'?1:p.label==='LH'?2:p.label==='LL'?3:p.label==='HL'?4:0]),anchors:anchors.map(a=>[bars.findIndex(b=>b.t===a.t),bars.findIndex(b=>b.t===a.confirmedT),a.kind==='high'?1:0]),spikes:bars.map((_,i)=>isConfirmationEntrySpike(bars,i)?1:0)});
}
console.log(JSON.stringify(fixtures));
