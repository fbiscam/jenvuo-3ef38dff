import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SWING_STRATEGY_TIMEFRAMES, CONFIRMATION_ENTRY_TIMEFRAMES, STRICT_SWING_CONFIRMATION_SECONDS, STEP_TRAILING_SECONDS } from "./swing-strategy-policy";
import { computeSmcOverlay } from "./smc-overlay";

describe("multi-timeframe swing strategy", () => {
  for (const [key, step] of [["15m", 900], ["30m", 1800], ["45m", 2700], ["1h", 3600], ["4h", 14400]] as const) {
    it(`${key} preserves the legacy closed retest engine outside confirmation mode`, () => {
      assert.equal(SWING_STRATEGY_TIMEFRAMES.has(key), true);
      const rows = Array.from({ length: 47 }, (_, i) => ({time: 1700000000+i*step, open:100, high:101, low:99, close:100, volume:0}));
      const set = (i:number, open:number, high:number, low:number, close:number) => { rows[i] = {...rows[i]!, open, high, low, close}; };
      set(10,106.5,107,106,106.5); set(23,100,101,80,100);
      set(36,104,108,102,105); set(37,104,104.5,102.5,103);
      set(38,103,104,102,102.5); set(39,102.5,107,100,101.5);
      set(43,98,99,95,98); set(44,98,101,97,100);
      const waiting = computeSmcOverlay(rows.slice(0,44),100,null);
      assert.equal(waiting.swingBreak?.entry,101.5); assert.equal(waiting.swingBreak?.sl,107);
      assert.equal(waiting.swingBreak?.exitT,undefined);
      const exited = computeSmcOverlay(rows,100,null);
      assert.equal(exited.swingBreak?.exitT,rows[44]!.time*1000);
      assert.equal(exited.swingBreak?.exitReason,"Fresh swing");
      assert.ok(exited.livePivots?.some(p=>p.t===rows[43]!.time*1000 && p.kind==="low"));
      assert.equal(exited.estimatedTp1,null);
    });
  }
  it("does not enable unrelated timeframes", () => {
    for (const key of ["1m","5m","10m"]) assert.equal(SWING_STRATEGY_TIMEFRAMES.has(key),false);
  });
  for (const [key, step] of [["30m",1800],["45m",2700],["1h",3600],["2h",7200],["3h",10800],["4h",14400],["6h",21600],["12h",43200],["1d",86400]] as const) {
    it(`${key} shares strict entry, breakeven and step-up trailing`, () => {
      assert.equal(CONFIRMATION_ENTRY_TIMEFRAMES.has(key), true);
      assert.equal(STRICT_SWING_CONFIRMATION_SECONDS.has(step), true);
      assert.equal(STEP_TRAILING_SECONDS.has(step), true);
      const values = Array.from({length:26},(_,i)=>i===15?[100,101,96,100]:i===10?[100,102.5,99,100]:[100,101,99,100]);
      values.push([100.5,104,99.5,100],[100,100.5,99.5,99.9],[99.9,100,97,97.5],[97.5,98,92,93]);
      const bars = values.map((v,i)=>({time:1700000000+i*step,open:v[0]!,high:v[1]!,low:v[2]!,close:v[3]!,volume:100}));
      const result=computeSmcOverlay(bars,93,null,{strict30m:STRICT_SWING_CONFIRMATION_SECONDS.has(step),stepTrailing:STEP_TRAILING_SECONDS.has(step)});
      assert.equal(result.swingBreak?.entry,97.5);
      assert.equal(result.swingBreak?.initialSl,100);
      assert.equal(result.swingBreak?.sl,95);
      assert.equal(result.swingBreak?.lockedR,1);
    });
  }
  it("keeps smaller timeframe confirmation/trailing disabled",()=>{
    for(const key of ["1m","3m","5m","10m","15m"])assert.equal(CONFIRMATION_ENTRY_TIMEFRAMES.has(key),false);
    for(const step of [60,180,300,600,900])assert.equal(STEP_TRAILING_SECONDS.has(step),false);
  });
});
import { withoutSwingTrade } from "./swing-strategy-policy";
describe("retired swing trade display", () => {
  it("disables saved trade levels without disabling High/Low or PA/Sweep", () => {
    const result = withoutSwingTrade({ swingBreak: true, swingPlan: true, earlyEntry: true, structure: true, priceAction: true, swingSweep: true });
    assert.equal(result.swingBreak, false); assert.equal(result.swingPlan, false); assert.equal(result.earlyEntry, false);
    assert.equal(result.structure, true); assert.equal(result.priceAction, true); assert.equal(result.swingSweep, true);
  });
});
