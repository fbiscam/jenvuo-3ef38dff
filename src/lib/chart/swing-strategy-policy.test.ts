import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SWING_STRATEGY_TIMEFRAMES } from "./swing-strategy-policy";
import { computeSmcOverlay } from "./smc-overlay";

describe("multi-timeframe swing strategy", () => {
  for (const [key, step] of [["15m", 900], ["30m", 1800], ["45m", 2700], ["1h", 3600], ["4h", 14400]] as const) {
    it(`${key} permits the same closed retest Entry/SL and first displayed opposite-swing exit`, () => {
      assert.equal(SWING_STRATEGY_TIMEFRAMES.has(key), true);
      const rows = Array.from({ length: 47 }, (_, i) => ({time: 1700000000+i*step, open:100, high:101, low:99, close:100, volume:0}));
      const set = (i:number, open:number, high:number, low:number, close:number) => { rows[i] = {...rows[i]!, open, high, low, close}; };
      set(10,106.5,107,106,106.5); set(23,100,101,80,100);
      set(36,104,108,102,105); set(37,104,104.5,102.5,103);
      set(38,103,104,102,102.5); set(39,102.5,107,100,101.5);
      set(43,98,99,95,98); set(44,98,101,97,100);
      const waiting = computeSmcOverlay(rows.slice(0,44),100,null,{strict30m:key==="30m"});
      assert.equal(waiting.swingBreak?.entry,101.5); assert.equal(waiting.swingBreak?.sl,107);
      assert.equal(waiting.swingBreak?.exitT,undefined);
      const exited = computeSmcOverlay(rows,100,null,{strict30m:key==="30m"});
      assert.equal(exited.swingBreak?.exitT,rows[44]!.time*1000);
      assert.equal(exited.swingBreak?.exitReason,"Fresh swing");
      assert.ok(exited.livePivots?.some(p=>p.t===rows[43]!.time*1000 && p.kind==="low"));
      assert.equal(exited.estimatedTp1,null);
    });
  }
  it("does not enable unrelated timeframes", () => {
    for (const key of ["1m","5m","10m","2h","1d"]) assert.equal(SWING_STRATEGY_TIMEFRAMES.has(key),false);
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
