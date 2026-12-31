import { describe, it } from "node:test";
import { expect } from "./test-expect";
import { buildLiveBars, liveStreamMatchesHistory } from "./live-candle";
import type { OhlcvBar } from "./indicators";

const bars: OhlcvBar[] = Array.from({ length: 24 }, (_, index) => ({
  time: 1_700_000_000 + index * 1800,
  open: 4260 + index * 0.1,
  high: 4262 + index * 0.1,
  low: 4258 + index * 0.1,
  close: 4261 + index * 0.1,
  volume: 100,
}));

describe("live candle normalization", () => {
  it("keeps live Gold updates enabled on the restored free Gate feed", () => {
    expect(liveStreamMatchesHistory("XAUUSD", "Gate")).toBe(true);
    const last = bars.at(-1)!;
    const updated = buildLiveBars(bars, last.close + 1, last.time);
    expect(updated.at(-1)?.close).toBe(last.close + 1);
    expect(updated.at(-1)?.open).toBe(last.open);
  });
  it("does not inject other spot or exchange ticks into Twelve Data Gold history", () => {
    expect(liveStreamMatchesHistory("XAUUSD", "Twelve Data")).toBe(false);
  });
  it("does not mix the EURUSDT stream into Yahoo forex history", () => {
    expect(liveStreamMatchesHistory("EURUSD", "Yahoo Finance")).toBe(false);
    expect(liveStreamMatchesHistory("EURUSD", undefined)).toBe(false);
    expect(liveStreamMatchesHistory("EURUSD", "Binance")).toBe(true);
    expect(liveStreamMatchesHistory("BTCUSD", "Binance")).toBe(true);
  });
  it("updates a valid active candle without changing its open", () => {
    const result = buildLiveBars(bars, 4265, bars.at(-1)?.time ?? 0);
    expect(result.at(-1)?.open).toBe(bars.at(-1)?.open);
    expect(result.at(-1)?.close).toBe(4265);
    expect(result.at(-1)?.high).toBe(4265);
  });

  it("rejects a mismatched quote that would create a full-height candle", () => {
    const result = buildLiveBars(bars, 2600, bars.at(-1)?.time ?? 0);
    expect(result.at(-1)?.close).toBe(bars.at(-1)?.close);
    expect(result.at(-1)?.low).toBe(bars.at(-1)?.low);
  });

  it("drops malformed OHLC rows before rendering", () => {
    const malformed = { ...bars[5], high: bars[5].low - 10 };
    const result = buildLiveBars([...bars, malformed], null, bars.at(-1)?.time ?? 0);
    expect(result.some((bar) => bar.high < bar.low)).toBe(false);
  });
});
 it("starts a new forming candle at the time boundary even with an unchanged price", () => {
    const last = bars.at(-1)!;
    const result = buildLiveBars(bars, last.close, last.time + 1800);
    expect(result.length).toBe(bars.length + 1);
    expect(result.at(-1)?.time).toBe(last.time + 1800);
    expect(result.at(-1)?.close).toBe(last.close);
    expect(result[result.length - 2]?.low).toBe(last.low);
 });
 it("shows a fresh live low immediately without moving earlier candles", () => {
    const last = bars.at(-1)!;
    const result = buildLiveBars(bars, last.low - 1, last.time);
    expect(result.at(-1)?.low).toBe(last.low - 1);
    expect(result[0]?.low).toBe(bars[0]?.low);
 });

import { reconcileLiveBars } from "./live-candle";
import assert from "node:assert/strict";

describe("forming candle recovery", () => {
  for(const [asset,price] of [["XAUUSD",3600],["BTCUSD",90000],["EURUSD",1.1]] as const){
    for(const step of [60,180,300,600,900,1800,2700,3600,7200,10800,14400,21600,43200,86400]){
      it(`${asset} ${step}s retains closed OHLC, current wicks and actual opening on refresh`,()=>{
        const unit=price*0.0001;
        const history=Array.from({length:24},(_,i)=>({time:1700000000+i*step,open:price,high:price+unit,low:price-unit,close:price,volume:100}));
        const bucket=history.at(-1)!.time+step;
        const observed=buildLiveBars(history,price+unit,bucket);
        const actual={time:bucket,open:price,high:price+2*unit,low:price-unit,close:price+unit/2,volume:100};
        const restored=buildLiveBars(reconcileLiveBars([...history,actual],observed,bucket),null,bucket);
        assert.deepEqual(restored.slice(0,-1),history);
        assert.deepEqual(restored.at(-1),actual);
        const ticked=buildLiveBars(restored,price+3*unit,bucket);
        assert.equal(ticked.at(-1)?.open,price);
        assert.equal(ticked.at(-1)?.high,price+3*unit);
        assert.equal(ticked.at(-1)?.low,price-unit);
      });
    }
  }
  it("real server opening replaces a synthetic quote and newer close survives a quote gap",()=>{
    const last=bars.at(-1)!;
    const bucket=last.time+1800;
    const synthetic=buildLiveBars(bars,last.close+2,bucket);
    const actual={...synthetic.at(-1)!,open:last.close,high:last.close+4,low:last.close-1,close:last.close+3,volume:100};
    const result=buildLiveBars(reconcileLiveBars([...bars,actual],synthetic,bucket),null,bucket);
    assert.equal(result.at(-1)?.open,actual.open);
    assert.equal(result.at(-1)?.close,actual.close);
  });
  it("keeps the candle visible during a null quote and preserves both wicks", () => {
    const last = bars.at(-1)!;
    const bucket = last.time + 1800;
    const first = buildLiveBars(bars, last.close, bucket);
    const high = buildLiveBars(first, last.close + 5, bucket);
    const low = buildLiveBars(high, last.close - 5, bucket);
    const recovered = buildLiveBars(reconcileLiveBars(bars, low, bucket), null, bucket);
    assert.equal(recovered.at(-1)?.time, bucket);
    assert.equal(recovered.at(-1)?.open, last.close);
    assert.equal(recovered.at(-1)?.high, last.close + 5);
    assert.equal(recovered.at(-1)?.low, last.close - 5);
  });
  it("uses real closed server OHLC after returning from a background tab", () => {
    const last = bars.at(-1)!;
    const bucket = last.time + 1800;
    const synthetic = buildLiveBars(bars, last.close, bucket);
    const actual = { ...synthetic.at(-1)!, high: last.close + 12, close: last.close + 10 };
    const server = [...bars, actual, { ...actual, time: bucket + 1800 }];
    const recovered = reconcileLiveBars(server, synthetic, bucket + 1800);
    assert.deepEqual(recovered.find(bar => bar.time === bucket), actual);
  });
  it("retains current observed extrema across a server refresh without freezing closed bars", () => {
    const last = bars.at(-1)!;
    const observed = buildLiveBars(bars, last.high + 2, last.time);
    const recovered = reconcileLiveBars(bars, observed, last.time);
    assert.equal(recovered.at(-1)?.high, last.high + 2);
    assert.equal(recovered.at(-1)?.open, last.open);
  });
});
it('rollover keeps the observed final close until a post-boundary server snapshot arrives',()=>{
 const last=bars.at(-1)!,bucket=last.time+1800;
 const observed=buildLiveBars(bars,last.close+5,last.time);
 const rollover=reconcileLiveBars(bars,observed,bucket,last.time-1);
 assert.equal(rollover.at(-1)?.close,last.close+5);
 const opened=buildLiveBars(rollover,last.close+5,bucket);
 assert.equal(opened.at(-2)?.close,opened.at(-1)?.open);
 const actual={...last,close:last.close+4,high:last.close+6};
 const corrected=reconcileLiveBars([...bars.slice(0,-1),actual],opened,bucket,last.time);
 assert.equal(corrected.at(-2)?.close,actual.close);
 assert.equal(corrected.at(-2)?.high,actual.high);
});
