import { it } from 'node:test';
import assert from 'node:assert/strict';
import { choppyMarket, entryPause, mondayOpenPause } from './entry-pause';
import { confirmationTrade } from './confirmation-trade';
import { computeSmcOverlay } from './smc-overlay';
import type { SwingHistoryBar } from './swing-entry-history';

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
it('Gold weekly opening is exactly three hours and DST-aware; BTC is exempt', () => {
  for (const [open,end] of [['2026-12-27T22:00:00Z','2026-12-28T01:00:00Z'],['2026-07-12T21:00:00Z','2026-07-13T00:00:00Z']]) {
    assert.equal(mondayOpenPause(Date.parse(open)-1,'XAUUSD'),false);
    assert.equal(mondayOpenPause(Date.parse(open),'XAUUSD'),true);
    assert.equal(mondayOpenPause(Date.parse(end)-1,'XAUUSD'),true);
    assert.equal(mondayOpenPause(Date.parse(end),'XAUUSD'),false);
    assert.equal(mondayOpenPause(Date.parse(open),'BTCUSD'),false);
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