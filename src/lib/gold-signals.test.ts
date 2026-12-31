import {it} from 'node:test';import assert from 'node:assert/strict';
import {formatRR,signalCounts,signalDayAllowed,signalDays,signalLabel,signalLockedProfit,signalMaxR,signalMonths,signalPerformance,signalPeriods,signalProfit,signalRange,signalResultsStart,signalRisk,signalRow,signalWinRate,signalWindowStart,stepTrailedSignal,GOLD_SIGNAL_REPLAY_OPTIONS} from './gold-signals';
import {computeSmcOverlay} from './chart/smc-overlay';
import {confirmationTrade} from './chart/confirmation-trade';
const trade={t:0,entryT:1800000,side:'BUY' as const,entry:100,sl:90};
it('Sunday includes today and the previous six trading days in UTC',()=>assert.deepEqual(signalDays(Date.parse('2026-12-27T11:00:00Z')),['2026-12-27','2026-12-25','2026-12-24','2026-12-23','2026-12-22','2026-12-21','2026-12-18']));
it('BUY targets use initial risk and entry time is candle CLOSE UTC',()=>{const row=signalRow({...trade,sl:100,initialSl:90,breakevenT:3600000},['Sweep'],[]);assert.equal(row.entryAt,'1970-01-01T01:00:00.000Z');assert.deepEqual([row.sl,row.tp1,row.tp2,row.tp3],[90,110,120,130]);assert.equal(row.r1,true);assert.equal(row.result,'Open');});
it('SELL targets and 1/2/3 milestones are directional',()=>{const row=signalRow({...trade,side:'SELL',sl:110},['Price action'],[{t:3600000,o:100,h:105,l:70,c:75}]);assert.deepEqual([row.tp1,row.tp2,row.tp3],[90,80,70]);assert.deepEqual([row.r1,row.r2,row.r3],[true,true,true]);});
it('stop-first ambiguous candle cannot award 3R',()=>{const row=signalRow({...trade,exitT:3600000,exit:90,exitReason:'SL'},['Sweep'],[{t:3600000,o:100,h:140,l:80,c:110}]);assert.equal(row.r3,false);assert.equal(row.result,'Loss');});
it('Win, Loss and Breakeven are separate from milestones',()=>{const rows=[signalRow({...trade,exitT:3600000,exit:120},['Sweep'],[]),signalRow({...trade,exitT:3600000,exit:90},['Sweep'],[]),signalRow({...trade,exitT:3600000,exit:100,exitReason:'Breakeven'},['Sweep'],[])];assert.deepEqual(signalCounts(rows),{All:3,Win:1,Loss:1,Breakeven:1,Open:0,'1:1':0,'1:2':0,'1:3':0});});
it('candles after a trade exits cannot add a reached target',()=>{const row=signalRow({...trade,exitT:3600000,exit:105},['Sweep'],[{t:5400000,o:110,h:140,l:110,c:130}]);assert.equal(row.r3,false);});

it('page window opens three months back and clamps short months',()=>{assert.equal(signalWindowStart(Date.parse('2026-12-27T11:00:00Z')),'2026-09-27');assert.equal(signalWindowStart(Date.parse('2027-05-31T00:00:00Z')),'2027-02-28');});
it('only days inside the three-month window can be selected',()=>{assert.equal(signalDayAllowed('2026-09-27','2026-09-27','2026-12-27'),true);assert.equal(signalDayAllowed('2026-09-26','2026-09-27','2026-12-27'),false);assert.equal(signalDayAllowed('2026-12-28','2026-09-27','2026-12-27'),false);assert.equal(signalDayAllowed('bad','2026-09-27','2026-12-27'),false);});
it('breakeven after 1:1 is labelled and counted as a win; open trades are excluded',()=>{const be=signalRow({...trade,breakevenT:3600000,exitT:5400000,exit:100,exitReason:'Breakeven'},['Sweep'],[]),loss=signalRow({...trade,exitT:3600000,exit:90},['Sweep'],[]),win=signalRow({...trade,exitT:3600000,exit:120},['Sweep'],[]),open=signalRow(trade,['Sweep'],[]);assert.equal(signalLabel(be),'Breakeven + Win');assert.equal(signalLabel(loss),'Loss');assert.deepEqual(signalWinRate([be,loss,win,open]),{wins:2,closed:3,rate:67});assert.equal(signalWinRate([open]).rate,null);});
it('a flat exit that never reached 1:1 is not a win',()=>{const flat=signalRow({...trade,exitT:3600000,exit:100},['Sweep'],[]);assert.equal(signalLabel(flat),'Breakeven');assert.deepEqual(signalWinRate([flat]),{wins:0,closed:1,rate:0});});

it('7/30/45/90 shortcuts count inclusive UTC days, including weekends',()=>{for(const p of [7,30,45,90]){const r=signalRange({period:String(p)},'2026-12-21','2027-03-27');assert.equal(r.days,p);assert.equal(r.to,'2027-03-27');}const all=signalRange({},'2026-12-21','2026-12-30');assert.deepEqual([all.from,all.to,all.days,all.period],['2026-12-21','2026-12-30',10,0]);assert.equal(signalRange({period:'7'},'2026-12-21','2026-12-30').from,'2026-12-24');});
it('custom range is bounded, invalid/reversed ranges fall back to every shown day',()=>{assert.equal(signalRange({from:'2026-12-01',to:'2026-12-07'},'2026-09-27','2026-12-27').days,7);assert.equal(signalRange({from:'2026-08-01',to:'2026-12-07'},'2026-09-27','2026-12-27').period,0);assert.equal(signalRange({from:'2026-12-07',to:'2026-12-01'},'2026-09-27','2026-12-27').period,0);});
it('win rate hidden for one/two/six days, shown for seven days',()=>{const win=signalRow({...trade,exitT:3600000,exit:110},['Sweep'],[]);for(const d of [1,2,6])assert.equal(signalPerformance([win],d).rate,null);assert.equal(signalPerformance([win],7).rate,100);assert.equal(signalRange({day:'2026-12-21'},'2026-09-27','2026-12-27').days,1);});
it('0.05-lot standard gold estimates BUY and SELL at $5 per $1 move',()=>{assert.equal(signalProfit({side:'BUY',entry:2600,exit:2610,result:'Win'}),50);assert.equal(signalProfit({side:'SELL',entry:2600,exit:2590,result:'Win'}),50);assert.equal(signalProfit({side:'BUY',entry:2600,exit:2596,result:'Loss'}),-20);assert.equal(signalProfit({side:'SELL',entry:2600,exit:2604,result:'Loss'}),-20);});
it('breakeven + win books 70% at 1:1 and open trades do not add unrealized profit',()=>{const be=signalRow({...trade,breakevenT:3600000,exitT:5400000,exit:100,exitReason:'Breakeven'},['Sweep'],[]),win=signalRow({...trade,exitT:3600000,exit:110},['Sweep'],[]),loss=signalRow({...trade,exitT:3600000,exit:96},['Sweep'],[]),open=signalRow(trade,['Sweep'],[]);const result=signalPerformance([be,win,loss,open],7);assert.equal(result.total,4);assert.equal(result.profit,65);assert.equal(result.priced,3);assert.equal(result.rate,67);assert.equal(signalProfit(open),null);assert.equal(signalProfit(be),35);const sell=signalRow({...trade,side:'SELL',sl:104,breakevenT:3600000,exitT:5400000,exit:100,exitReason:'Breakeven'},['Sweep'],[]);assert.equal(signalProfit(sell),14);const flat=signalRow({...trade,exitT:3600000,exit:100},['Sweep'],[]);assert.equal(signalProfit(flat),0);});
it('profit uses 70% at 1R and the recorded exit for 30%, not reached 3R',()=>{const row=signalRow({...trade,exitT:5400000,exit:101.123},['Sweep'],[{t:3600000,o:100,h:130,l:99,c:110}]);assert.equal(row.r3,true);assert.equal(signalProfit(row),36.68);});
it('BUY and SELL wins include partial profit; losses without 1R retain full risk',()=>{
 for(const side of ['BUY','SELL'] as const){const sign=side==='BUY'?1:-1;
 assert.equal(signalProfit({side,entry:100,exit:100+sign*20,result:'Win',r1:true,tp1:100+sign*10}),65);
 assert.equal(signalProfit({side,entry:100,exit:100-sign*10,result:'Loss',r1:false,tp1:100+sign*10}),-50);
 }
});
it('archived screenshot win recalculates to $37.79 without changing its recorded prices',()=>{
 const archived={side:'SELL' as const,entry:3617.4456800000003,exit:3616.5969550000004,result:'Win' as const,r1:true,tp1:3607.0113550000005};
 const before=JSON.stringify(archived);assert.equal(signalProfit(archived),37.79);assert.equal(JSON.stringify(archived),before);
});
it('Signals replay enables Gold weekly-open pause instead of issuing a new entry',()=>{
 const start=Date.parse('2026-12-27T22:00:00Z');
 const bars=Array.from({length:28},(_,i)=>({time:(start+(i-27)*1800000)/1000,open:i===27?99.9:i===26?100.5:100,high:i===26?104:i===10?102.5:101,low:i===27?97:i===26?99.5:i===15?96:99,close:i===27?97.3:100,volume:0}));
 const paused=computeSmcOverlay(bars,97.3,null,GOLD_SIGNAL_REPLAY_OPTIONS);
 const unpaused=computeSmcOverlay(bars,97.3,null,{...GOLD_SIGNAL_REPLAY_OPTIONS,signalAsset:'BTCUSD'});
 assert.ok(unpaused.swingBreak);assert.equal(paused.swingBreak,null);
});
it('Signals risk settings lock 1R after 2R for BUY and SELL',()=>{
 for(const sell of [false,true]){
 const rows=Array.from({length:23},(_,i)=>({t:i*1800000,o:100,h:105,l:95,c:100}));
 rows[20]={t:20*1800000,o:100,h:105,l:95,c:101};
 rows[21]={t:21*1800000,o:101,h:113.1,l:100,c:110};
 rows[22]={t:22*1800000,o:110,h:111,l:106,c:106.5};
 const bars=sell?rows.map(b=>({...b,o:200-b.o,h:200-b.l,l:200-b.h,c:200-b.c})):rows;
 const history: import('./chart/swing-entry-history').SwingEntryTrade[]=[];
 const guided=confirmationTrade(bars,[{t:18*1800000,swingT:18*1800000,confirmedT:20*1800000,price:sell?105:95,kind:sell?'high':'low'}],[],null,10,true,history,GOLD_SIGNAL_REPLAY_OPTIONS.signalAsset,GOLD_SIGNAL_REPLAY_OPTIONS.stepTrailing);
 assert.equal(guided?.sl,sell?93:107);assert.equal(guided?.exit,sell?93:107);
 assert.equal(signalProfit(signalRow(guided!,['Price action'],bars)),30);
 }
});
it('month-year choices contain only months intersecting the permitted date window',()=>{assert.deepEqual(signalMonths('2026-09-27','2026-12-27'),['2026-09','2026-10','2026-11','2026-12']);assert.deepEqual(signalMonths('2026-11-30','2027-02-28'),['2026-11','2026-12','2027-01','2027-02']);});

it('page starts on Dec 21, 2026 and longer shortcuts unlock only as real days pass',()=>{assert.deepEqual(signalPeriods('2026-12-30'),[7]);assert.deepEqual(signalPeriods('2027-01-20'),[7,30]);assert.equal(signalRange({period:'30'},'2026-12-21','2026-12-30').period,0);assert.equal(signalResultsStart('2026-09-29'),'2026-12-21');assert.equal(signalResultsStart('2027-01-15'),'2027-01-15');});

const HALF=1800000,at=(i:number)=>new Date(i*HALF).toISOString();
const saved=(over:Partial<import('./gold-signals').GoldSignal>={}):import('./gold-signals').GoldSignal=>({id:'x-SELL',strategies:['Price action'],side:'SELL',entryAt:at(1),entry:100,sl:110,currentSl:100,tp1:90,tp2:80,tp3:70,breakevenAt:at(2),exitAt:at(4),exit:99,result:'Win',r1:true,r2:true,r3:false,...over});
it('archived 1:2 trade that fell back exits its last 30% at 1:1, keeping Entry, SL and targets',()=>{
 const old=saved(),bars=[{t:0,o:101,h:102,l:99,c:100},{t:HALF,o:100,h:101,l:79,c:85},{t:2*HALF,o:85,h:95,l:84,c:94},{t:3*HALF,o:94,h:100,l:93,c:99}];
 const fixed=stepTrailedSignal(old,bars);
 assert.deepEqual([fixed.exit,fixed.currentSl,fixed.result,fixed.exitAt],[90,90,'Win',at(3)]);
 assert.deepEqual([fixed.entry,fixed.sl,fixed.tp1,fixed.tp2,fixed.tp3,fixed.entryAt,fixed.id],[old.entry,old.sl,old.tp1,old.tp2,old.tp3,old.entryAt,old.id]);
 assert.equal(signalProfit(old),36.5);assert.equal(signalProfit(fixed),50);
});
it('the screenshot trade (1R = 10.43) moves from $37.79 to $52.17 under the step-up stop',()=>{
 const old=saved({entry:3617.4456800000003,sl:3627.880005,currentSl:3617.4456800000003,tp1:3607.0113550000005,tp2:3596.57703,tp3:3586.142705,exit:3616.5969550000004});
 const bars=[{t:0,o:3620,h:3621,l:3617,c:3617.4456800000003},{t:HALF,o:3617,h:3618,l:3596,c:3600},{t:2*HALF,o:3600,h:3606,l:3599,c:3605},{t:3*HALF,o:3605,h:3617,l:3604,c:3616.6}];
 assert.equal(signalProfit(old),37.79);assert.equal(signalProfit(stepTrailedSignal(old,bars)),52.17);
});
it('step-up repair can lower a result: a 1:2 trade stopped at 1:1 loses the later run',()=>{
 const old=saved({exit:60,r3:true}),bars=[{t:0,o:101,h:102,l:99,c:100},{t:HALF,o:100,h:101,l:79,c:85},{t:2*HALF,o:85,h:91,l:84,c:88},{t:3*HALF,o:88,h:89,l:60,c:60}];
 const fixed=stepTrailedSignal(old,bars);assert.equal(fixed.exit,90);assert.equal(fixed.r3,false);assert.equal(signalProfit(old),95);assert.equal(signalProfit(fixed),50);
});
it('repair leaves a trade alone when the stepped stop was never hit, 1:2 was not reached, the trade is open or its entry candle is missing',()=>{
 const run=[{t:0,o:101,h:102,l:99,c:100},{t:HALF,o:100,h:101,l:79,c:82},{t:2*HALF,o:82,h:85,l:78,c:84},{t:3*HALF,o:84,h:86,l:83,c:85}];
 const held=saved({exit:85}),kept=stepTrailedSignal(held,run);
 assert.deepEqual([kept.exit,kept.exitAt,kept.result,kept.currentSl],[85,held.exitAt,'Win',90]);
 const be=saved({r2:false,exit:100,result:'Breakeven'});assert.equal(stepTrailedSignal(be,run),be);
 const open=saved({result:'Open',exit:null,exitAt:null});assert.equal(stepTrailedSignal(open,run),open);
 assert.equal(stepTrailedSignal(held,run.slice(1)),held);
});
it('repair follows a uniform feed rescale and ignores candles after the recorded exit',()=>{
 const old=saved(),bars=[{t:0,o:101,h:102,l:99,c:100},{t:HALF,o:100,h:101,l:79,c:85},{t:2*HALF,o:85,h:95,l:84,c:94},{t:3*HALF,o:94,h:100,l:93,c:99},{t:4*HALF,o:99,h:99,l:50,c:50}].map(b=>({t:b.t,o:b.o/2,h:b.h/2,l:b.l/2,c:b.c/2}));
 assert.equal(stepTrailedSignal(old,bars).exit,90);
 const late=saved({exitAt:at(3),exit:94});assert.equal(stepTrailedSignal(late,[{t:0,o:101,h:102,l:99,c:100},{t:HALF,o:100,h:101,l:79,c:85},{t:2*HALF,o:85,h:89,l:84,c:88},{t:3*HALF,o:88,h:95,l:87,c:94}]).exit,94);
});
it('uncapped maxR tracks 1:6 and 1:10+ runs, with step-stop fallback for older stored rows',()=>{
  const run=signalRow({...trade,side:'SELL',entry:3610.87,sl:3614.22},['Price action'],[{t:3600000,o:3610,h:3611,l:3585.43,c:3588}]);
  assert.equal(run.maxR,7.59);
  assert.equal(formatRR(signalMaxR(run)),'1:7.6');
  const big=signalRow({...trade,entry:100,sl:90},['Sweep'],[{t:3600000,o:100,h:205,l:99,c:200}]);
  assert.equal(formatRR(signalMaxR(big)),'1:10.5');
  const legacy=saved({entry:3610.87,sl:3614.22,currentSl:3594.12,exit:null,exitAt:null,result:'Open',r1:true,r2:true,r3:true});
  assert.equal(formatRR(signalMaxR(legacy)),'1:6');
  assert.equal(formatRR(0),'—');
});
it('signalRisk computes SL points and 0.05-lot USD risk; open trades show locked minimum profit only after 1:1',()=>{
  assert.deepEqual(signalRisk({entry:3610.87378,sl:3614.21708}),{points:3.34,usd:16.72});
  const openPre=saved({entry:100,sl:110,currentSl:110,tp1:90,r1:false,r2:false,exit:null,exitAt:null,result:'Open'});
  assert.equal(signalLockedProfit(openPre),null);
  const openLocked=saved({entry:100,sl:110,currentSl:80,tp1:90,r1:true,r2:true,r3:true,exit:null,exitAt:null,result:'Open'});
  assert.equal(signalLockedProfit(openLocked),65);
  assert.equal(signalProfit(openLocked),null);
});
it('selected lot scales all 70/30 dollars, not points or realized R',async()=>{
 const {signalProfitBreakdown,signalLot}=await import('./gold-signals');
 const row=saved({side:'BUY',entry:100,sl:90,tp1:110,exit:110});
 for(const lot of [0.01,0.02,0.05,0.10]){
  const b=signalProfitBreakdown(row,lot)!;
  assert.equal(b.total,1000*lot);assert.equal(b.booked,700*lot);assert.equal(b.runner,300*lot);
  assert.equal(b.points,10);assert.equal(b.realizedR,1);
  assert.equal(signalRisk(row,lot).usd,1000*lot);
  assert.equal(signalPerformance([row],7,lot).profit,b.total);
 }
 const be=signalProfitBreakdown({...row,exit:100,result:'Breakeven'},0.05)!;
 assert.equal(be.total,35);assert.equal(be.realizedR,0.7);assert.equal(be.runner,0);
 assert.equal(signalLot('0.02'),0.02);assert.equal(signalLot('100'),0.05);
 assert.equal(signalLot(undefined),0.05);
});
