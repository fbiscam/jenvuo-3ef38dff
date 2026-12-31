import { it } from 'node:test';
import assert from 'node:assert/strict';
import { advanceIssuedSignal, issuedSignalAllowed, observeIssuedSignal, replayLatestIssuedSignal, type IssuedSignal } from './issued-signal';
const sell: IssuedSignal={trade:{t:0,entryT:1000,side:'SELL',entry:3606.05,sl:3613.46},strategies:['Price action'],processedT:1000};
it('an issued SELL becomes a loss when its pivot vanishes on the SL candle',()=>{
 const rows=[{t:1000,o:3610.28,h:3613.46,l:3605.63,c:3606.05},{t:2000,o:3606.05,h:3613.05,l:3604.81,c:3610.74},{t:3000,o:3610.83,h:3620.37,l:3609.84,c:3618.32}];
 const settled=observeIssuedSignal(sell,null,rows);
 assert.equal(settled?.trade.exit,3613.46);assert.equal(settled?.trade.exitReason,'SL');assert.equal(settled?.trade.exitT,3000);
 assert.equal(settled?.trade.entry,3606.05);assert.equal(settled?.trade.sl,3613.46);
});
it('closed last signal stays until a newer issued entry; old signals never replace it',()=>{
 const closed=advanceIssuedSignal(sell,[{t:2000,o:3610,h:3620,l:3609,c:3618}]);
 assert.deepEqual(observeIssuedSignal(closed,null,[]),closed);
 assert.equal(observeIssuedSignal(closed,{...sell,trade:{...sell.trade,entryT:500}},[])?.trade.entryT,1000);
 assert.equal(observeIssuedSignal(closed,{...sell,trade:{...sell.trade,entryT:3000}},[])?.trade.entryT,3000);
});
it('1R/2R step-up never replays an earlier candle against an already promoted stop',()=>{
 const buy:IssuedSignal={trade:{t:0,entryT:1000,side:'BUY',entry:100,sl:90},strategies:['Sweep']};
 const first=advanceIssuedSignal(buy,[{t:2000,o:100,h:121,l:95,c:118}]);
 assert.equal(first.trade.sl,110);assert.equal(first.trade.exitT,undefined);
 const same=advanceIssuedSignal(first,[{t:2000,o:100,h:121,l:95,c:118}]);
 assert.equal(same.trade.exitT,undefined);
 const next=advanceIssuedSignal(same,[{t:2000,o:100,h:121,l:95,c:118},{t:3000,o:118,h:119,l:109,c:111}]);
 assert.equal(next.trade.exit,110);assert.equal(next.trade.exitReason,'Trailing stop');
});
it('cold-open causal replay retains the last signal even when final prefixes have no entry',()=>{
 const bars=Array.from({length:24},(_,i)=>({time:i+1,open:100,high:101,low:99,close:100}));
 let calls=0;
 const latest=replayLatestIssuedSignal(bars,prefix=>{calls++;return prefix.at(-1)!.time===21?{trade:{t:20000,entryT:21000,side:'SELL',entry:100,sl:101},strategies:['Price action']}:null;});
 assert.equal(calls,4);assert.equal(latest?.trade.entryT,21000);assert.equal(latest?.trade.exitReason,'SL');
});
it('a quiet recent window still restores the last older issued signal on reload',()=>{
 const bars=Array.from({length:100},(_,i)=>({time:i+1,open:100,high:101,low:99,close:100}));
 const latest=replayLatestIssuedSignal(bars,prefix=>prefix.at(-1)!.time===25?{trade:{t:24000,entryT:25000,side:'SELL',entry:100,sl:101},strategies:['Price action']}:null);
 assert.equal(latest?.trade.entryT,25000);assert.equal(latest?.trade.exitReason,'SL');
});
it('paused-time last entries are hidden, allowed closed signals survive until a newer entry',()=>{
 const at=(hour:number)=>({...sell,trade:{...sell.trade,entryT:Date.parse(`2026-12-29T${String(hour).padStart(2,'0')}:30:00Z`)}});
 assert.equal(issuedSignalAllowed(at(0),'XAUUSD',1800),true); // 06:00 PKT opens
 assert.equal(issuedSignalAllowed(at(23),'XAUUSD',1800),false);
 assert.equal(issuedSignalAllowed(at(7),'XAUUSD',1800),false); // 13:00 PKT
 assert.equal(issuedSignalAllowed(at(9),'XAUUSD',1800),true); // 15:00 PKT
 assert.equal(issuedSignalAllowed(at(23),'BTCUSD',1800),true);
 assert.equal(issuedSignalAllowed(at(23),'XAUUSD',900),true);
 assert.equal(observeIssuedSignal(sell,null,[])?.trade.entryT,sell.trade.entryT);
});
it('a live trailing touch remains closed through bounce, refresh and next candle',()=>{
 const buy:IssuedSignal={trade:{t:0,entryT:1000,side:'BUY',entry:100,sl:90},strategies:['Price action']};
 const armed=advanceIssuedSignal(buy,[],{t:2000,o:100,h:121,l:95,c:119});
 assert.equal(armed.trade.exitT,undefined);
 const repeated=advanceIssuedSignal(armed,[],{t:2000,o:100,h:121,l:95,c:118});
 assert.equal(repeated.trade.exitT,undefined);
 const rollover=advanceIssuedSignal(repeated,[{t:2000,o:100,h:121,l:95,c:118}],{t:3000,o:118,h:120,l:110,c:119});
 assert.equal(rollover.trade.exit,110);assert.equal(rollover.trade.exitReason,'Trailing stop');
 const bounced=observeIssuedSignal(rollover,buy,[{t:2000,o:100,h:121,l:95,c:118},{t:3000,o:118,h:130,l:110,c:129}]);
 assert.equal(bounced?.trade.exit,110);assert.equal(bounced?.trade.exitT,3000);
});
it('cold replay closes the +6R stop on its wick even when the candle closes back above it',()=>{
 const buy:IssuedSignal={trade:{t:0,entryT:1000,side:'BUY',entry:3533.41,sl:3526.92},strategies:['Price action']};
 const stop=3533.41+6*(3533.41-3526.92);
 const closed=[{t:2000,o:3534,h:3580,l:3534,c:3578},{t:3000,o:3578,h:3579,l:3572.03,c:3575}];
 const fresh=advanceIssuedSignal(buy,closed);
 assert.equal(fresh.trade.exitReason,'Trailing stop');assert.equal(fresh.trade.exit,stop);
 assert.equal(fresh.trade.exitT,3000);
 const refreshed=advanceIssuedSignal(buy,closed,{t:4000,o:3575,h:3593,l:3574,c:3593});
 assert.equal(refreshed.trade.exit,stop);assert.equal(refreshed.trade.exitT,3000);
});
