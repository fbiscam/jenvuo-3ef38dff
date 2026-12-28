import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { confirmationTrade, exitSwingLabel, oneCandleExitTurn } from "./confirmation-trade";
import { swingLevelsVisible } from "./swing-entry-history";
import { computeSmcOverlay } from "./smc-overlay";
import type { ConfirmationAnchor } from "./confirmation-30m";
import type { SwingHistoryBar } from "./swing-entry-history";

const rows: SwingHistoryBar[] = [
  { t: 1000, o: 102, h: 110, l: 100, c: 104 },
  { t: 2000, o: 104, h: 106, l: 101, c: 102 },
  { t: 3000, o: 102, h: 103, l: 97, c: 98 },
];
const anchor: ConfirmationAnchor = { t: 1000, swingT: 1000, confirmedT: 3000, price: 110, kind: "high" };
const mirror = (bars: SwingHistoryBar[]) => bars.map(b => ({ ...b, o: 200-b.o, h: 200-b.l, l: 200-b.h, c: 200-b.c }));
const buy: ConfirmationAnchor = { ...anchor, price: 90, kind: "low" };

describe("confirmation entry-candle stop", () => {
  it("SELL uses the entry-confirming candle high, not the swing or Candle 2", () => {
    const trade = confirmationTrade(rows, [anchor], []);
    assert.equal(trade?.entry, 98);
    assert.equal(trade?.sl, 103);
  });
  it("BUY uses the entry-confirming candle low", () => {
    const trade = confirmationTrade(mirror(rows), [buy], []);
    assert.equal(trade?.entry, 102);
    assert.equal(trade?.sl, 97);
  });
  it("first-reaction confirmation uses that same Candle 2 wick", () => {
    const trade = confirmationTrade(rows.slice(0, 2), [{ ...anchor, confirmedT: 2000 }], []);
    assert.equal(trade?.entry, 102);
    assert.equal(trade?.sl, 106);
  });
  it("does not borrow a future or missing Candle 2", () => {
    assert.equal(confirmationTrade(rows, [{ ...anchor, confirmedT: 1000 }], []), null);
    assert.equal(confirmationTrade(rows, [{ ...anchor, t: 500 }], []), null);
  });
  it("rejects a stop on the wrong side of entry", () => {
    const bad = rows.map(b => b.t === 3000 ? { ...b, h: 108, c: 108 } : b);
    assert.equal(confirmationTrade(bad, [anchor], []), null);
    assert.equal(confirmationTrade(mirror(bad), [buy], []), null);
  });
  it("hits the frozen entry candle stop before a later swing or new entry", () => {
    const later = { t: 4000, o: 100, h: 107, l: 99, c: 103 };
    const sell = confirmationTrade([...rows, later], [anchor], []);
    const long = confirmationTrade(mirror([...rows, later]), [buy], []);
    assert.equal(sell?.exitReason, "SL"); assert.equal(sell?.exit, 103);
    assert.equal(long?.exitReason, "SL"); assert.equal(long?.exit, 97);
  });
  it("hides risk levels at a newly displayed opposite swing", () => {
    const forming = { t: 4000, o: 98, h: 100, l: 96, c: 99 };
    const trade = confirmationTrade(rows, [anchor], [{ t: 3500, kind: "low" }], forming);
    assert.equal(trade?.exitReason, "Fresh swing"); assert.equal(trade?.exit, 99);
  });
});

describe("fast exit chart integration", () => {
  for (const step of [1800, 2700, 3600, 14400]) {
    it(`keeps entry evidence separate from provisional exit on ${step}s`, () => {
      const values = Array.from({ length: 26 }, (_, i) => i === 15 ? [100,101,96,100] : i === 10 ? [100,102.5,99,100] : [100,101,99,100]);
      values.push([100.5,104,99.5,100],[100,100.5,99.5,99.9],[99.9,100,97,97.5],[97.5,98,92,93],[98.1,99,92.5,98.2]);
      const bars = values.map((v, i) => ({ time: 1700000000 + i * step, open: v[0]!, high: v[1]!, low: v[2]!, close: v[3]!, volume: 0 }));
      const waiting = computeSmcOverlay(bars.slice(0,-1),93,bars.at(-1)!,{strict30m:true});
      if(step===1800){assert.equal(waiting.swingBreak?.exitReason,"Breakeven");assert.equal(waiting.swingBreak?.sl,97.5);assert.equal(waiting.swingBreak?.exit,97.5);}else assert.equal(waiting.swingBreak?.exitT, undefined);
      const exited = computeSmcOverlay(bars,98.2,null,{strict30m:true});
      assert.equal(exited.swingBreak?.entry,97.5); assert.equal(exited.swingBreak?.sl,step===1800?97.5:100);
      assert.equal(exited.swingBreak?.exitT,bars[30]!.time*1000);
      if(step===1800){assert.equal(exited.swingBreak?.exitReason,"Breakeven");assert.equal(exited.swingBreak?.exitTurn,undefined);}else assert.ok(exited.livePivots.some(p=>p.t===bars[29]!.time*1000 && p.kind==="low" && p.confirmIn>0));
      assert.ok(!exited.confirmationAnchors?.some(a=>a.t===bars[29]!.time*1000));
      assert.ok(exited.swingBreak && !swingLevelsVisible(exited.swingBreak));
      const weak = {time:1700000000+31*step,open:98.2,high:101,low:98,close:100.5,volume:0};
      const rejected = computeSmcOverlay([...bars,weak],100.5,null,{strict30m:true});
      assert.ok(!rejected.confirmationAnchors?.some(a=>a.t===bars[29]!.time*1000));
      assert.ok(rejected.swingBreak && !swingLevelsVisible(rejected.swingBreak));
      // This close exceeds the existing 60% reversal-control requirement.
      const next = {...weak,close:100.9};
      const restored = computeSmcOverlay([...bars,next],100.9,null,{strict30m:true});
      assert.ok(restored.confirmationAnchors?.some(a=>a.t===bars[29]!.time*1000 && a.confirmedT===next.time*1000));
      assert.equal(restored.swingBreak?.side,"BUY"); assert.equal(restored.swingBreak?.entry,100.9);
      assert.equal(restored.swingBreak?.sl,98);
      assert.ok(restored.swingBreak && swingLevelsVisible(restored.swingBreak));
      const mirrored = [...bars,next].map(b=>({...b,open:200-b.open,high:200-b.low,low:200-b.high,close:200-b.close}));
      const mirroredExit = computeSmcOverlay(mirrored.slice(0,-1),101.8,null,{strict30m:true});
      assert.equal(mirroredExit.swingBreak?.side,"BUY");
      assert.equal(mirroredExit.swingBreak?.exitT,bars[30]!.time*1000);
      assert.ok(mirroredExit.swingBreak && !swingLevelsVisible(mirroredExit.swingBreak));
      const mirroredEntry = computeSmcOverlay(mirrored,99.1,null,{strict30m:true});
      assert.equal(mirroredEntry.swingBreak?.side,"SELL");
      assert.equal(mirroredEntry.swingBreak?.entry,99.1);
      assert.equal(mirroredEntry.swingBreak?.sl,102);
      assert.ok(mirroredEntry.swingBreak && swingLevelsVisible(mirroredEntry.swingBreak));
    });
  }
});

const falling: SwingHistoryBar[] = [...rows,
  { t: 4000, o: 98, h: 99, l: 90, c: 92 },
  { t: 5000, o: 92, h: 101, l: 91, c: 100 },
];
describe("one closed candle exit only", () => {
  it("SELL exits on the first bullish close above the local Low candle High", () => {
    const trade = confirmationTrade(falling, [anchor], []);
    assert.equal(trade?.exitT, 5000); assert.equal(trade?.exit, 100);
    assert.deepEqual(trade?.exitTurn, { t: 4000, price: 90, kind: "low" });
    assert.equal(trade?.exitReason, "Fresh swing");
    assert.ok(trade && !swingLevelsVisible(trade));
    // The exit may lose money: no profit threshold or guarantee.
    assert.ok(trade && trade.exit! > trade.entry);
  });
  it("BUY mirrors the first bearish close below the local High candle Low", () => {
    const trade = confirmationTrade(mirror(falling), [buy], []);
    assert.equal(trade?.exitT, 5000); assert.equal(trade?.exit, 100);
    assert.deepEqual(trade?.exitTurn, { t: 4000, price: 110, kind: "high" });
  });
  it("does not exit on an unclosed reaction or small green pause", () => {
    const trade = confirmationTrade(falling.slice(0, -1), [anchor], [], falling.at(-1)!);
    assert.equal(trade?.exitT, undefined);
    const pause = [...falling.slice(0, -1), { t: 5000, o: 92, h: 98, l: 91, c: 95 }];
    assert.equal(confirmationTrade(pause, [anchor], [])?.exitT, undefined);
  });
  it("rejects a retaken wick and a non-local turn", () => {
    const retaken = [...falling.slice(0, -1), { ...falling[4]!, l: 89 }];
    assert.equal(oneCandleExitTurn(retaken, 4, "SELL", 3000), null);
    const notLow = falling.map(b => b.t === 3000 ? { ...b, l: 89 } : b);
    assert.equal(oneCandleExitTurn(notLow, 4, "SELL", 3000), null);
  });
  it("stop wins on the same candle as a fast turn", () => {
    const stopped = [...falling.slice(0, -1), { ...falling[4]!, h: 107 }];
    const trade = confirmationTrade(stopped, [anchor], []);
    assert.equal(trade?.exitReason, "SL"); assert.equal(trade?.exit, 103);
    assert.equal(trade?.exitTurn, undefined);
  });
  it("does not borrow a pre-entry extreme", () => {
    assert.equal(oneCandleExitTurn(falling, 4, "SELL", 5000), null);
  });
  it("keeps exit latched after a later continuation", () => {
    const trade = confirmationTrade([...falling, { t: 6000, o: 100, h: 101, l: 85, c: 86 }], [anchor], []);
    assert.equal(trade?.exitT, 5000); assert.equal(trade?.exit, 100);
  });
  it("only new PA/Sweep confirmation restores Entry/SL at the next swing", () => {
    const next: ConfirmationAnchor = { t: 4000, swingT: 4000, confirmedT: 5000, price: 90, kind: "low" };
    const exited = confirmationTrade(falling, [anchor], []);
    assert.ok(exited && !swingLevelsVisible(exited));
    const entered = confirmationTrade(falling, [anchor, next], []);
    assert.equal(entered?.side, "BUY"); assert.equal(entered?.entry, 100);
    assert.equal(entered?.sl, 91); assert.ok(entered && swingLevelsVisible(entered));
  });
});
it('breakeven guidance never selects an extra same-side entry', () => {
  const history = [...rows,
    {t:4000,o:98,h:99,l:90,c:90},
    {t:5000,o:90,h:99,l:89,c:98},
    {t:6000,o:98,h:99,l:89,c:97}];
  const later: ConfirmationAnchor={t:4000,swingT:4000,confirmedT:6000,price:99,kind:'high'};
  const baseline=confirmationTrade(history,[anchor,later],[]);
  const guided=confirmationTrade(history,[anchor,later],[],null,10,true);
  assert.equal(baseline?.entryT,3000);
  assert.equal(guided?.entryT,baseline?.entryT);
  assert.equal(guided?.entry,baseline?.entry);
  assert.equal(guided?.exitReason,'Breakeven');
});
it('Terminal trailing uses the same entry and initial stop; default archive replay stays at Entry',()=>{
 const b=[...rows,{t:4000,o:97,h:98,l:88,c:89},{t:5000,o:89,h:92,l:83,c:84},{t:6000,o:84,h:87,l:78,c:79}];
 const original=confirmationTrade(b,[anchor],[],null,10,true);
 const trailing=confirmationTrade(b,[anchor],[],null,10,true,undefined,undefined,true);
 assert.equal(trailing?.entryT,original?.entryT);assert.equal(trailing?.entry,original?.entry);
 assert.equal(trailing?.initialSl,original?.initialSl);
 assert.equal(trailing?.lockedR,3);assert.equal(trailing?.sl,83);
 assert.equal(original?.sl,98);assert.equal(trailing?.exitT,undefined);
});


it("email history retains an earlier trade milestone after a new opposite entry", () => {
  const extended = [...rows, {t:4000,o:98,h:99,l:92,c:93}, {t:5000,o:93,h:99,l:93,c:98}, {t:6000,o:98,h:101,l:97,c:100}];
  const next: ConfirmationAnchor = {t:4000,swingT:4000,confirmedT:6000,price:92,kind:"low"};
  const history: import("./swing-entry-history").SwingEntryTrade[] = [];
  const latest = confirmationTrade(extended,[anchor,next],[],null,10,true,history);
  assert.equal(history.length,2);
  assert.equal(history[0]?.entry,98);
  assert.equal(history[0]?.breakevenT,4000);
  assert.equal(history[0]?.partialClosePercent,70);
  assert.equal(latest?.entry,100);
  assert.deepEqual(latest,confirmationTrade(extended,[anchor,next],[],null,10,true));
});

describe("exit swing name (display only)", () => {
  const highs = [{ t: 1000, kind: "high" as const, price: 110 }, { t: 2000, kind: "low" as const, price: 100 }];
  it("names the opposite swing against the previous swing of its kind", () => {
    assert.equal(exitSwingLabel([...highs, { t: 5000, kind: "high", price: 112 }], "high", 3000), "HH");
    assert.equal(exitSwingLabel([...highs, { t: 5000, kind: "high", price: 108 }], "high", 3000), "LH");
    assert.equal(exitSwingLabel([...highs, { t: 5000, kind: "low", price: 98 }], "low", 3000), "LL");
    assert.equal(exitSwingLabel([...highs, { t: 5000, kind: "low", price: 101 }], "low", 3000), "HL");
    assert.equal(exitSwingLabel(highs, "high", 3000, { t: 4000, price: 109 }), "LH");
  });
  it("stays unnamed without an earlier swing or a price", () => {
    assert.equal(exitSwingLabel([{ t: 5000, kind: "high", price: 112 }], "high", 3000), undefined);
    assert.equal(exitSwingLabel([{ t: 1000, kind: "high" }, { t: 5000, kind: "high" }], "high", 3000), undefined);
  });
});
