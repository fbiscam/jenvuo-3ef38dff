import { it } from 'node:test';
import assert from 'node:assert/strict';
import { choppyMarket, entryPause, mondayOpenPause } from './entry-pause';
import { confirmationTrade } from './confirmation-trade';
import { computeSmcOverlay } from './smc-overlay';
import type { SwingHistoryBar } from './swing-entry-history';
import { replaySwingEntries } from './swing-entry-history';

const start = Date.parse('2026-12-29T10:00:00Z');
const bars = (closes: number[], time = start): SwingHistoryBar[] => closes.map((c, i) => ({ t: time + i * 1800000, o: c, h: c + 2, l: c - 2, c }));

it('pauses repeated overlapping range candles but allows directional progress', () => {
  assert.equal(choppyMarket(bars([100,101,100,101,100,101,100,101])), true);
  assert.equal(choppyMarket(bars([100,102,104,106,108,110,112,114])), false);
  assert.equal(choppyMarket(bars([100,100,100,100,100,100,100,100])), false);
  assert.equal(choppyMarket(bars([100,101,100])), false);
});
it('alternating observed swings block low-progress moves, never future swings', () => {
  const b = bars([100,102,103,101,100,102,103,102]);
  const swings = b.slice(2,6).map((b,i) => ({confirmedT:b.t,kind:i%2?'low' as const:'high' as const}));
  assert.equal(choppyMarket(b,swings),true);
  assert.equal(choppyMarket(b,swings.map(s=>({...s,confirmedT:s.confirmedT+86400000}))),false);
});
it('rapid overlapping opposite swings pause even with a directional larger leg', () => {
  const b=bars([100,102,101,104,105,106,107,108]);
  const swings=b.slice(3,7).map((b,i)=>({confirmedT:b.t,kind:i%2?'low' as const:'high' as const}));
  assert.equal(choppyMarket(b,swings),true);
  assert.equal(choppyMarket(b,swings.map(s=>({...s,confirmedT:s.confirmedT+86400000}))),false);
  const trend=bars([100,104,108,112,116,120,124,128]);
  assert.equal(choppyMarket(trend,swings),false);
});
it('frequent overlapping candle reversals pause without requiring confirmed anchors',()=>{
 assert.equal(choppyMarket(bars([100,102,101,103,102,104,103,105])),true);
});
it('Gold weekly opening is exactly three hours and DST-aware; BTC is exempt', () => {
  for (const [open,end] of [['2026-12-27T22:00:00Z','2026-12-28T01:00:00Z'],['2026-07-12T21:00:00Z','2026-07-13T00:00:00Z']]) {
    assert.equal(mondayOpenPause(Date.parse(open)-1,'XAUUSD'),false);
    assert.equal(mondayOpenPause(Date.parse(open),'XAUUSD'),true);
    assert.equal(mondayOpenPause(Date.parse(end)-1,'XAUUSD'),true);
    assert.equal(mondayOpenPause(Date.parse(end),'XAUUSD'),false);
    assert.equal(mondayOpenPause(Date.parse(open),'BTCUSD'),false);
    assert.equal(mondayOpenPause(Date.parse(open),'EURUSD'),true);
    assert.equal(mondayOpenPause(Date.parse(end),'EURUSD'),false);
  }
  assert.equal(mondayOpenPause(Date.parse('2026-12-29T22:00:00Z'),'XAUUSD'),false);
});
it('decision uses candle close, not pivot or candle-open time', () => {
  const b=bars([100,101],Date.parse('2026-12-27T21:00:00Z'));
  assert.equal(entryPause(b,[],'XAUUSD'),'Monday open · Wait');
  assert.equal(entryPause(b,[],'XAUUSD',Date.parse('2026-12-28T01:00:00Z')),null);
});
const sellBars: SwingHistoryBar[] = [
  {t:start,o:102,h:110,l:100,c:104},
  {t:start+1800000,o:104,h:106,l:101,c:102},
  {t:start+3600000,o:102,h:103,l:97,c:98},
];
const anchor={t:start,swingT:start,confirmedT:start+3600000,price:110,kind:'high' as const};
it('allowed entry, stop and first stop exit are identical; later chop never removes trade', () => {
  const b=[...sellBars,{t:start+5400000,o:100,h:107,l:99,c:103},...bars([100,101,100,101,100,101,100,101],start+7200000)];
  assert.deepEqual(confirmationTrade(b,[anchor],[],null,10,false,undefined,'XAUUSD'),confirmationTrade(b,[anchor],[],null,10));
  assert.equal(confirmationTrade(b,[anchor],[],null,10,false,undefined,'XAUUSD')?.exitReason,'SL');
});
it('historical Monday entry and BE history are vetoed, not merely hidden afterwards', () => {
  const time=Date.parse('2026-12-27T22:00:00Z'), offset=time-start;
  const b=sellBars.map(b=>({...b,t:b.t+offset})), a={...anchor,t:anchor.t+offset,swingT:anchor.swingT+offset,confirmedT:anchor.confirmedT+offset};
  assert.ok(confirmationTrade(b,[a],[]));
  const history: NonNullable<ReturnType<typeof confirmationTrade>>[]=[];
  assert.equal(confirmationTrade(b,[a],[],null,10,true,history,'XAUUSD'),null);
  assert.deepEqual(history,[]);
});
it('historical chop entry disappears on replay even if later candles trend', () => {
  const b=bars([100,101,100,101,100,101,100,101]);
  const a={t:b[5]!.t,swingT:b[5]!.t,confirmedT:b[7]!.t,price:103,kind:'high' as const};
  assert.ok(confirmationTrade(b,[a],[]));
  assert.equal(confirmationTrade(b,[a],[],null,10,false,undefined,'XAUUSD'),null);
  assert.equal(confirmationTrade([...b,...bars([103,105,107],start+8*1800000)],[a],[],null,10,false,undefined,'XAUUSD'),null);
});
it('overlay shows wait and preserves structural pivots with historical vetoes', () => {
  const b=bars(Array.from({length:40},(_,i)=>i%2?101:100));
  const o=b.map(b=>({time:b.t/1000,open:b.o,high:b.h,low:b.l,close:b.c,volume:0}));
  const before=computeSmcOverlay(o,101,null,{strict30m:true});
  const after=computeSmcOverlay(o,101,null,{strict30m:true,signalAsset:'XAUUSD'});
  assert.equal(after.entryPause,'Choppy / Wait');
  assert.deepEqual(after.pivots,before.pivots);
});
it('overlay removes real historical PA/Sweep entries and Watch markers during weekly open', () => {
  const values = Array.from({length:26},(_,i)=>i===15?[100,101,96,100]:i===10?[100,102.5,99,100]:[100,101,99,100]);
  values.push([100.5,104,99.5,100],[100,100.5,99.5,99.9],[99.9,100,97,97.5]);
  const first=Date.parse('2026-12-27T22:00:00Z')/1000-27*1800;
  const o=values.map((v,i)=>({time:first+i*1800,open:v[0]!,high:v[1]!,low:v[2]!,close:v[3]!,volume:0}));
  const original=computeSmcOverlay(o,97.5,null,{strict30m:true});
  assert.ok(original.swingBreak);
  assert.ok(original.confirmationAnchors?.length);
  const filtered=computeSmcOverlay(o,97.5,null,{strict30m:true,signalAsset:'XAUUSD'});
  assert.equal(filtered.swingBreak,null);
  assert.equal(filtered.confirmationAnchors?.length,0);
  assert.equal(filtered.swingWatches?.length,0);
  assert.equal(filtered.entryPause,'Monday open · Wait');
  for (const a of original.confirmationAnchors ?? []) {
    assert.equal(filtered.priceAction?.[a.t],undefined);
    assert.equal(filtered.swingSweeps?.[a.t],undefined);
  }
  assert.deepEqual(filtered.pivots,original.pivots);
});
it('non-strict replay cannot bypass Monday entry pause and remains identical outside it', () => {
  const b=Array.from({length:43},(_,t)=>({t,o:100,h:101,l:99,c:100}));
  b[10]={t:10,o:106.5,h:107,l:106,c:106.5};
  b[23]={t:23,o:100,h:101,l:80,c:100};
  b[36]={t:36,o:104,h:108,l:102,c:105};
  b[37]={t:37,o:104,h:104.5,l:102.5,c:103};
  b[38]={t:38,o:103,h:104,l:102,c:102.5};
  b[39]={t:39,o:102.5,h:107,l:100,c:101.5};
  const shifted=(time:number)=>b.map(b=>({...b,t:time+(b.t-39)*1800000}));
  const monday=shifted(Date.parse('2026-12-27T22:30:00Z'));
  assert.equal(replaySwingEntries(monday).length,1);
  assert.equal(replaySwingEntries(monday,10,null,false,'XAUUSD').length,0);
  const normal=shifted(start);
  assert.deepEqual(replaySwingEntries(normal,10,null,false,'XAUUSD'),replaySwingEntries(normal));
});