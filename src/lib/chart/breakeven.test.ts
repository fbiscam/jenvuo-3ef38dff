import {it} from 'node:test';import assert from 'node:assert/strict';
import {advanceBreakeven,retainTrailingStop} from './breakeven';import type {SwingEntryTrade} from './swing-entry-history';
const trade=(side:'BUY'|'SELL'='BUY'):SwingEntryTrade=>({t:0,entryT:1000,side,entry:100,sl:side==='BUY'?90:110});
it('exactly +1R moves BUY SL to Entry without changing initial risk',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:110,l:101,c:109});assert.equal(t.sl,100);assert.equal(t.initialSl,90);assert.equal(t.exitT,undefined);});
it('below +1R keeps initial Candle-2 SL',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:109.99,l:95,c:108});assert.equal(t.sl,90);assert.equal(t.breakevenT,undefined);});
it('SELL mirrors +1R and later entry-touch exit',()=>{const t=trade('SELL');advanceBreakeven(t,{t:2000,o:99,h:99,l:90,c:91});assert.equal(t.sl,100);advanceBreakeven(t,{t:3000,o:95,h:101,l:92,c:99});assert.equal(t.exitReason,'Breakeven');assert.equal(t.exit,100);});
it('original SL wins ambiguous same-candle stop and +1R',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:100,h:110,l:89,c:108});assert.equal(t.exitReason,'SL');assert.equal(t.exit,90);});
it('live candle arms and later live price exits, without using pre-arm wick',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:110,l:99,c:109},true);assert.equal(t.exitT,undefined);advanceBreakeven(t,{t:2000,o:101,h:111,l:99,c:100},true);assert.equal(t.exitReason,'Breakeven');assert.equal(t.exit,100);assert.equal(t.exitOnForming,true);});
it('never modifies entry candle or already exited trades',()=>{const t=trade();advanceBreakeven(t,{t:1000,o:100,h:120,l:80,c:110});assert.equal(t.sl,90);t.exitT=1500;advanceBreakeven(t,{t:2000,o:101,h:120,l:101,c:110});assert.equal(t.sl,90);});
it('at 1R books 70 percent guidance and leaves 30 percent with entry SL',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:110,l:101,c:109});assert.equal(t.partialClosePercent,70);assert.equal(t.remainingPercent,30);assert.equal(t.sl,t.entry);advanceBreakeven(t,{t:3000,o:109,h:115,l:105,c:114});assert.equal(t.partialClosePercent,70);});
it('does not book 70 percent before 1R or if original stop is hit first',()=>{const t=trade();advanceBreakeven(t,{t:2000,o:101,h:109,l:95,c:108});assert.equal(t.partialClosePercent,undefined);const stopped=trade();advanceBreakeven(stopped,{t:2000,o:100,h:110,l:89,c:108});assert.equal(stopped.partialClosePercent,undefined);});
for (const side of ['BUY','SELL'] as const) {
 it(`${side}: 1R to Entry then 2R to 1R, 3R to 2R and every following step`,()=>{
  const t=trade(side),sign=side==='BUY'?1:-1;
  for(let r=1;r<=6;r++){
   const o=100+(r*10-9)*sign, a=100+r*10*sign,b=100+(r*10-9)*sign;
   advanceBreakeven(t,{t:1000+r*1000,o,h:Math.max(a,b),l:Math.min(a,b),c:100+(r*10-1)*sign},false,true);
   assert.equal(t.sl,100+(r-1)*10*sign);assert.equal(t.lockedR,r-1);
   assert.equal(t.exitT,undefined);assert.equal(t.initialSl,side==='BUY'?90:110);
  }
 });
}
it('a direct jump to 5R locks 4R, without awarding an earlier ambiguous wick exit',()=>{
 const t=trade();advanceBreakeven(t,{t:2000,o:100,h:150,l:95,c:149},false,true);
 assert.equal(t.sl,140);assert.equal(t.lockedR,4);assert.equal(t.exitT,undefined);
});
it('stop never moves backward on a smaller later excursion or refresh',()=>{
 const t=trade();advanceBreakeven(t,{t:2000,o:100,h:140,l:95,c:139},true,true);
 advanceBreakeven(t,{t:2000,o:100,h:135,l:95,c:134},true,true);
 assert.equal(t.sl,130);assert.equal(t.exitT,undefined);
 const retained=retainTrailingStop({...trade(),sl:100,breakevenT:2000},t);
 assert.equal(retained.sl,130);assert.equal(retained.lockedR,3);assert.equal(retained.initialSl,90);
 const sell=retainTrailingStop({...trade('SELL'),sl:100,breakevenT:2000},{...trade('SELL'),sl:70,initialSl:110,breakevenT:2000,lockedR:3});
 assert.equal(sell.sl,70);
});
it('a later trailing-stop hit exits at the stop; a gap receives the worse opening price',()=>{
 const t=trade();advanceBreakeven(t,{t:2000,o:100,h:130,l:95,c:129},false,true);
 advanceBreakeven(t,{t:3000,o:118,h:125,l:115,c:119},false,true);
 assert.equal(t.exitReason,'Trailing stop');assert.equal(t.exit,118);
});
it('old stop wins same-candle ambiguity, but a close below a newly locked stop proves exit',()=>{
 const stopped=trade();advanceBreakeven(stopped,{t:2000,o:100,h:140,l:89,c:139},false,true);
 assert.equal(stopped.exitReason,'SL');assert.equal(stopped.exit,90);
 const t=trade();advanceBreakeven(t,{t:2000,o:100,h:120,l:95,c:105},false,true);
 assert.equal(t.sl,110);assert.equal(t.exit,110);assert.equal(t.exitReason,'Trailing stop');
});
for (const side of ['BUY','SELL'] as const) {
 it(`${side} same-candle newly observed wick touch closes an already armed stop`,()=>{
  const t={...trade(side),initialSl:side==='BUY'?90:110,sl:side==='BUY'?110:90,breakevenT:2000,lockedR:1};
  const buy=side==='BUY';
  advanceBreakeven(t,{t:3000,o:buy?119:81,h:buy?120:85,l:buy?115:80,c:buy?119:81},true,true);
  assert.equal(t.exitT,undefined);
  advanceBreakeven(t,{t:3000,o:buy?119:81,h:buy?120:90,l:buy?110:80,c:buy?119:81},true,true);
  assert.equal(t.exitReason,'Trailing stop');assert.equal(t.exit,buy?110:90);
 });
 it(`${side} live armed stop closes on a wick touch despite a bounce`,()=>{
  const t=trade(side), buy=side==='BUY';
  advanceBreakeven(t,{t:2000,o:100,h:buy?121:105,l:buy?95:79,c:buy?119:81},true,true);
  assert.equal(t.exitT,undefined);
  advanceBreakeven(t,{t:3000,o:buy?119:81,h:buy?120:90,l:buy?110:80,c:buy?118:82},true,true);
  assert.equal(t.exitReason,'Trailing stop');assert.equal(t.exit,buy?110:90);
  advanceBreakeven(t,{t:3000,o:buy?119:81,h:buy?130:95,l:buy?110:70,c:buy?129:71},true,true);
  assert.equal(t.exit,buy?110:90);assert.equal(t.exitT,3000);
 });
 it(`${side} pre-arm wick cannot exit on repeated ticks or candle rollover`,()=>{
  const t=trade(side), buy=side==='BUY';
  const bar={t:2000,o:100,h:buy?121:105,l:buy?95:79,c:buy?119:81};
  advanceBreakeven(t,bar,true,true);
  advanceBreakeven(t,{...bar,c:buy?118:82},true,true);
  assert.equal(t.exitT,undefined);
  advanceBreakeven(t,{...bar,c:buy?118:82},false,true);
  assert.equal(t.exitT,undefined);
  advanceBreakeven(t,{...bar,c:buy?110:90},true,true);
  assert.equal(t.exitReason,'Trailing stop');
 });
}
for (const side of ['BUY','SELL'] as const) {
 it(`${side}: closed wick below a previously armed stop cannot be discarded as an unchanged live wick`,()=>{
  const buy=side==='BUY', t=trade(side);
  advanceBreakeven(t,{t:2000,o:100,h:buy?121:105,l:buy?95:79,c:buy?119:81},false,true);
  const touch={t:3000,o:buy?118:82,h:buy?119:90,l:buy?110:81,c:buy?118:82};
  // A retained tick observation is not grounds to discard the finalized OHLC.
  t.liveRiskBar={t:3000,h:touch.h,l:touch.l};
  advanceBreakeven(t,touch,false,true);
  assert.equal(t.exitReason,'Trailing stop');assert.equal(t.exit,buy?110:90);
  advanceBreakeven(t,{...touch,c:buy?125:75},true,true);
  assert.equal(t.exitT,3000);
 });
}
