import {it} from "node:test";
import assert from "node:assert/strict";
import {freshMilestone, milestoneSoundKey, observeChartSound} from "./milestone-sound";
import type {SwingEntryTrade} from "./swing-entry-history";
const trade = {entryT:100,entry:10,sl:9,side:"BUY"} as SwingEntryTrade;
it("Entry and +1R have separate stable sound keys",()=>{assert.equal(milestoneSoundKey(trade),"100:entry");assert.equal(milestoneSoundKey({...trade,breakevenT:200}),"100:breakeven");});
it("exited and absent trades cannot emit an Entry sound",()=>{assert.equal(milestoneSoundKey({...trade,exitT:250}),null);assert.equal(milestoneSoundKey(null),null);});
it('access loading followed by an old trade is a silent baseline',()=>{
 const loading=observeChartSound(null,'gold',null,false);
 const restored=observeChartSound(loading.state,'gold','100:breakeven',true);
 assert.equal(restored.sound,false);
 assert.equal(observeChartSound(restored.state,'gold','200:entry',true).sound,true);
});
it('same Entry, BE and exit events never beep again after disappearing',()=>{
 let state=observeChartSound(null,'gold',null,true).state;
 for(const key of ['100:entry','100:breakeven','100:exit']){
  const next=observeChartSound(state,'gold',key,true);assert.equal(next.sound,true);
  state=observeChartSound(next.state,'gold',null,true).state;
  const repeated=observeChartSound(state,'gold',key,true);assert.equal(repeated.sound,false);state=repeated.state;
 }
});
it('timeframe changes and access restoration stay silent',()=>{
 const baseline=observeChartSound(null,'gold:30',null,true).state;
 assert.equal(observeChartSound(baseline,'gold:60','100:entry',true).sound,false);
 const suspended=observeChartSound(baseline,'gold:30',null,false).state;
 assert.equal(observeChartSound(suspended,'gold:30','200:entry',true).sound,false);
});
it('late historical milestones do not sound; new closed entry and live BE can',()=>{
 assert.equal(freshMilestone(trade,2100,1000),false);
 assert.equal(freshMilestone(trade,1100,1000),true);
 assert.equal(freshMilestone({...trade,breakevenT:1200},1300,1000),true);
 assert.equal(freshMilestone({...trade,breakevenT:1200},2200,1000),true);
 const baseline=observeChartSound(null,'gold',null,true).state;
 assert.equal(observeChartSound(baseline,'gold','100:entry',true,false).sound,false);
});
