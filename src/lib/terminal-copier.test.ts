import { it } from 'node:test';
import assert from 'node:assert/strict';
import { copierLot, copierPartial, copierChartAllowed, copierWire, retainCopierSignal } from './terminal-copier';
import { botAccessFor, licenseLimit } from './mt5-licenses';
import { terminalEntryAllowed } from './terminal-entry-email';
import type { IssuedSignal } from './chart/issued-signal';
it('0.05 lots per $2500, with fixed override and no round-up',()=>{
 for(const [balance,lot] of [[1000,.02],[2500,.05],[5000,.1],[7500,.15]] as const)assert.equal(copierLot(balance,.01,.01,10),lot);
 assert.equal(copierLot(499,.01,.01,10),0);assert.equal(copierLot(2500,.01,.01,10,.03),.03);assert.equal(copierLot(100000,.01,.01,1),1);
});
it('70 percent partial respects the broker step and leaves a valid runner',()=>{
 assert.equal(copierPartial(.05,.01,.01),.03);assert.equal(copierPartial(.1,.01,.01),.07);assert.equal(copierPartial(.01,.01,.01),0);
});
it('Gold M30 only, broker suffix allowed',()=>{assert.equal(copierChartAllowed('XAUUSD',30),true);assert.equal(copierChartAllowed('XAUUSDm',30),true);assert.equal(copierChartAllowed('GOLD',30),true);assert.equal(copierChartAllowed('GOLD.pro',30),true);assert.equal(copierChartAllowed('GOLD',60),false);for(const [symbol,timeframe] of [['EURUSD',30],['BTCUSD',30],['XAUUSD',60],['XAUUSD',15]] as const)assert.equal(copierChartAllowed(symbol,timeframe),false);});
it('Ultra-only active paid plan; two IP slots; no Free/trial/missing-expiry',()=>{
 const now=Date.parse('2026-12-31T10:00Z');const sub={plan_id:'ultra',status:'active',is_trial:false,current_period_end:'2027-01-31T10:00Z'};
 assert.equal(botAccessFor(sub,false,now),'ultra');assert.equal(licenseLimit('ultra'),2);
 for(const plan_id of ['free','pro','elite','premium','vip']){assert.equal(botAccessFor({...sub,plan_id},false,now),null);assert.equal(licenseLimit(plan_id),0);}
 for(const change of [{is_trial:true},{current_period_end:null},{current_period_end:'2026-12-30T10:00Z'},{status:'cancelled'}])assert.equal(botAccessFor({...sub,...change},true,now),null);
});
const signal:IssuedSignal={trade:{t:1000,entryT:1000,side:'BUY',entry:100,sl:90},strategies:[]};
it('closed signals never reopen; only a newer id replaces them',()=>{
 const closed={...signal,trade:{...signal.trade,exitT:2000,exit:110}};
 assert.deepEqual(retainCopierSignal(closed,signal),closed);assert.deepEqual(retainCopierSignal(closed,null),closed);
 const next={...signal,trade:{...signal.trade,entryT:3000}};assert.deepEqual(retainCopierSignal(closed,next),next);
});
it('recomputed state never loosens an armed stop or forgets the partial',()=>{
 const armed={...signal,trade:{...signal.trade,sl:120,lockedR:2,breakevenT:2000}};const kept=retainCopierSignal(armed,signal);
 assert.equal(kept?.trade.sl,120);assert.equal(kept?.trade.breakevenT,2000);assert.equal(kept?.trade.lockedR,2);
});
it('late/closed trade never instructs a new entry',()=>{const entryT=Date.parse('2026-12-31T06:00Z');const trade={...signal.trade,entryT};assert.equal(copierWire(trade,entryT+1800001,true).entry_allowed,true);assert.equal(copierWire(trade,entryT+1800000+300001,true).entry_allowed,false);assert.equal(copierWire({...trade,exitT:entryT+1900000},entryT+1900000,true).entry_allowed,false);});
it('Gold sessions and USD news pause new entries; calendar failure fails closed',()=>{
 const at=Date.parse('2026-12-31T07:30Z');const trade={...signal.trade,entryT:at-1800000};assert.equal(terminalEntryAllowed(trade,at,[]),false);
 const open=Date.parse('2026-12-31T05:00Z'),t={...signal.trade,entryT:open-1800000};assert.equal(terminalEntryAllowed(t,open,[]),true);assert.equal(terminalEntryAllowed(t,open,null),false);
 assert.equal(terminalEntryAllowed(t,open,[{country:'USD',impact:'High',date:new Date(open+1800000).toISOString()} as any]),false);
});
