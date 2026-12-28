import {it} from 'node:test';import assert from 'node:assert/strict';
import {signalDays,signalRow,signalCounts,signalWindowStart,signalDayAllowed,signalLabel,signalWinRate,signalRange,signalProfit,signalPerformance,signalMonths,signalPeriods,signalResultsStart,GOLD_SIGNAL_REPLAY_OPTIONS} from './gold-signals';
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

it('7/30/45/90 shortcuts count inclusive UTC days, including weekends',()=>{for(const p of [7,30,45,90]){const r=signalRange({period:String(p)},'2026-12-21','2027-03-27');assert.equal(r.days,p);assert.equal(r.to,'2027-03-27');}assert.equal(signalRange({},'2026-09-27','2026-12-27').from,'2026-12-21');});
it('custom range is bounded, invalid/reversed ranges fall back to seven days',()=>{assert.equal(signalRange({from:'2026-12-01',to:'2026-12-07'},'2026-09-27','2026-12-27').days,7);assert.equal(signalRange({from:'2026-08-01',to:'2026-12-07'},'2026-09-27','2026-12-27').period,7);assert.equal(signalRange({from:'2026-12-07',to:'2026-12-01'},'2026-09-27','2026-12-27').period,7);});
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

it('only Last 7 days is offered on 27 Dec 2026; 30/45/90 unlock after that many days',()=>{assert.deepEqual(signalPeriods('2026-12-27'),[7]);assert.deepEqual(signalPeriods('2027-01-25'),[7]);assert.deepEqual(signalPeriods('2027-01-26'),[7,30]);assert.deepEqual(signalPeriods('2027-02-09'),[7,30]);assert.deepEqual(signalPeriods('2027-02-10'),[7,30,45]);assert.deepEqual(signalPeriods('2027-03-26'),[7,30,45]);assert.deepEqual(signalPeriods('2027-03-27'),[7,30,45,90]);});
it('a locked period in the address falls back to Last 7 days',()=>{for(const p of ['30','45','90']){const r=signalRange({period:p},'2026-12-21','2026-12-27');assert.equal(r.period,7);assert.equal(r.from,'2026-12-21');assert.equal(r.days,7);}assert.equal(signalRange({period:'30'},'2026-12-21','2027-01-26').period,30);});
it('page shows nothing older than the first seven-day window, then follows the three-month window',()=>{assert.equal(signalResultsStart('2026-09-27'),'2026-12-21');assert.equal(signalResultsStart('2027-01-15'),'2027-01-15');});
