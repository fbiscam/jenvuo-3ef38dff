import { it } from 'node:test';
import assert from 'node:assert/strict';
import { entryPause, scheduledEntryPause } from './entry-pause';
import { computeSmcOverlay } from './smc-overlay';
import { confirmationTrade } from './confirmation-trade';
import { advanceIssuedSignal } from './issued-signal';
import { STRICT_SWING_CONFIRMATION_SECONDS } from './swing-strategy-policy';
import type { SwingHistoryBar } from './swing-entry-history';

it('Gold pauses both approved PKT windows, with exact inclusive/exclusive boundaries', () => {
  for (const [start, end] of [['2026-12-28T19:00:00Z','2026-12-29T01:00:00Z'],['2026-12-29T07:00:00Z','2026-12-29T10:00:00Z']]) {
    for (const seconds of STRICT_SWING_CONFIRMATION_SECONDS) {
      assert.equal(scheduledEntryPause(Date.parse(start)-1,'XAUUSD',seconds),false);
      assert.equal(scheduledEntryPause(Date.parse(start),'XAUUSD',seconds),true);
      assert.equal(scheduledEntryPause(Date.parse(end)-1,'XAUUSD',seconds),true);
      assert.equal(scheduledEntryPause(Date.parse(end),'XAUUSD',seconds),false);
    }
  }
});
it('new scheduled pauses never apply below 30M or to unknown markets', () => {
  const time=Date.parse('2026-12-29T08:00:00Z');
  for (const seconds of [60,180,300,600,900]) {
    for (const asset of ['XAUUSD','EURUSD','BTCUSD']) assert.equal(scheduledEntryPause(time,asset,seconds),false);
  }
  assert.equal(scheduledEntryPause(time,'UNKNOWN',1800),false);
  assert.equal(scheduledEntryPause(NaN,'XAUUSD',1800),false);
  assert.equal(scheduledEntryPause(time,'XAUUSD',NaN),false);
});
it('BTC does not inherit the unhelpful Gold clock windows', () => {
  for (let hour=0;hour<24;hour++) {
    assert.equal(scheduledEntryPause(Date.parse('2026-12-29T00:00:00Z')+hour*3600000,'BTCUSD',1800),false);
  }
});
it('EUR/USD pauses 21:00–03:00 PKT across midnight, not the Gold windows', () => {
  for (const seconds of STRICT_SWING_CONFIRMATION_SECONDS) {
    for (const [time, expected] of [
      ['2026-12-29T15:59:59.999Z',false],
      ['2026-12-29T16:00:00Z',true],
      ['2026-12-29T18:59:59.999Z',true],
      ['2026-12-29T19:00:00Z',true],
      ['2026-12-29T21:59:59.999Z',true],
      ['2026-12-29T22:00:00Z',false],
      ['2026-12-29T23:00:00Z',false],
      ['2026-12-29T08:00:00Z',false],
    ] as const) assert.equal(scheduledEntryPause(Date.parse(time),'EURUSD',seconds),expected);
  }
});
it('a paused confirming close cannot be issued later when the window ends', () => {
  const first=Date.parse('2026-12-29T06:00:00Z');
  const b:SwingHistoryBar[]=[{t:first,o:102,h:110,l:100,c:104},{t:first+1800000,o:104,h:106,l:101,c:102},{t:first+3600000,o:102,h:103,l:97,c:98}];
  const a={t:first,swingT:first,confirmedT:first+3600000,price:110,kind:'high' as const};
  assert.ok(confirmationTrade(b,[a],[]));
  const history:NonNullable<ReturnType<typeof confirmationTrade>>[]=[];
  const later=[...b,...Array.from({length:7},(_,i)=>({t:first+(i+3)*1800000,o:98,h:99,l:97,c:98}))];
  assert.equal(confirmationTrade(later,[a],[],null,10,true,history,'XAUUSD',true),null);
  assert.deepEqual(history,[]);
});
it('already issued positions keep their stop and step-up trailing inside a pause', () => {
  const entryT=Date.parse('2026-12-28T18:00:00Z');
  const s={trade:{t:entryT,entryT,side:'BUY' as const,entry:100,sl:90},strategies:['Price action']};
  const b:SwingHistoryBar[]=[{t:entryT,o:100,h:100,l:100,c:100},{t:entryT+1800000,o:100,h:121,l:100,c:119},{t:entryT+3600000,o:119,h:119,l:109,c:111}];
  assert.equal(entryPause(b,[],'XAUUSD'),'Session pause · Wait');
  const result=advanceIssuedSignal(s,b);
  assert.equal(result.trade.sl,110);
  assert.equal(result.trade.exit,110);
  assert.equal(result.trade.exitT,entryT+3600000);
  assert.equal(result.trade.entry,100);
});
it('an issued SELL can hit its original SL during a paused session without disappearing', () => {
  const entryT=Date.parse('2026-12-29T06:00:00Z');
  const s={trade:{t:entryT,entryT,side:'SELL' as const,entry:100,sl:110},strategies:['Sweep']};
  const b=[{t:entryT,o:100,h:100,l:100,c:100},{t:entryT+1800000,o:100,h:111,l:99,c:110}];
  assert.equal(entryPause(b,[],'XAUUSD'),'Session pause · Wait');
  const result=advanceIssuedSignal(s,b);
  assert.equal(result.trade.exit,110);
  assert.equal(result.trade.exitReason,'SL');
  assert.equal(result.trade.entryT,entryT);
  assert.deepEqual(result.strategies,['Sweep']);
});
it('weekly gaps do not change the inferred candle close used for timing', () => {
  const end=Date.parse('2026-12-29T06:30:00Z');
  const b=[{t:end-3*86400000-1800000,o:100,h:101,l:99,c:100},{t:end-3*86400000,o:100,h:101,l:99,c:100},{t:end,o:100,h:101,l:99,c:100}];
  assert.equal(entryPause(b,[],'XAUUSD'),'Session pause · Wait');
});
it('one shortened session bucket does not change a 45M decision to 30M', () => {
  const last=Date.parse('2026-12-29T06:15:00Z');
  const times=[last-9900000,last-7200000,last-4500000,last-1800000,last];
  const b=times.map(t=>({t,o:100,h:101,l:99,c:100}));
  // 45M close is 12:00 PKT (blocked); 30M would incorrectly say 11:45.
  assert.equal(entryPause(b,[],'XAUUSD'),'Session pause · Wait');
});
it('explicit timeframe judges a sparse first candle at its actual confirming close',()=>{
 const t=Date.parse('2026-12-30T06:30:00Z');
 const b=[{t,o:100,h:101,l:99,c:100}];
 assert.equal(entryPause(b,[],'XAUUSD',undefined,1800),'Session pause · Wait');
 assert.equal(entryPause(b,[],'XAUUSD',undefined,900),null);
 assert.equal(entryPause(b,[],'BTCUSD',undefined,1800),null);
});
for (const seconds of STRICT_SWING_CONFIRMATION_SECONDS) for (const [asset, close] of [['XAUUSD','2026-12-29T07:30:00Z'],['EURUSD','2026-12-29T16:30:00Z']] as const) it(`${asset} scheduled pause removes PA/Sweep/Watch, not structure, on ${seconds}s`, () => {
  const values=Array.from({length:26},(_,i)=>i===15?[100,101,96,100]:i===10?[100,102.5,99,100]:[100,101,99,100]);
  values.push([100.5,104,99.5,100],[100,100.5,99.5,99.9],[99.9,100,97,97.5]);
  const first=Date.parse(close)/1000-29*seconds;
  const b=values.map((v,i)=>({time:first+i*seconds,open:v[0]!,high:v[1]!,low:v[2]!,close:v[3]!,volume:0}));
  const original=computeSmcOverlay(b,97.5,null,{strict30m:true});
  const filtered=computeSmcOverlay(b,97.5,null,{strict30m:true,signalAsset:asset});
  assert.ok(original.swingBreak);
  assert.equal(filtered.swingBreak,null);
  assert.equal(filtered.confirmationAnchors?.length,0);
  assert.equal(filtered.swingWatches?.length,0);
  for (const a of original.confirmationAnchors??[]) {
    assert.equal(filtered.priceAction?.[a.t],undefined);
    assert.equal(filtered.swingSweeps?.[a.t],undefined);
  }
  assert.deepEqual(filtered.pivots,original.pivots);
});