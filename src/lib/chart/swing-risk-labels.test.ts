import { it } from "node:test";
import assert from "node:assert/strict";
import { swingRiskLabels, closedTradeLabels, stackLabelBaselines } from "./swing-risk-labels";

it("Breakeven replaces both overlapping Entry and SL labels", () => {
  assert.deepEqual(swingRiskLabels({t:0,entryT:1,side:"BUY",entry:100,sl:100,breakevenT:2}), [["Breakeven",100,"#16803c"]]);
});
it("Entry and SL stay separate before +1R", () => {
  assert.deepEqual(swingRiskLabels({t:0,entryT:1,side:"SELL",entry:100,sl:110}).map(([name,price])=>[name,price]), [["SELL ENTRY",100],["SL",110]]);
});
it('trailing displays the actual protected stop, not the old Entry-level breakeven',()=>{
 const rows=swingRiskLabels({t:0,entryT:1,side:'BUY',entry:100,sl:120,breakevenT:2,lockedR:2});
 assert.deepEqual(rows.map(([name,price])=>[name,price]),[['BUY ENTRY',100],['Trailing SL +2R',120]]);
});
it("a trade closed at its entry price prints one combined label, not Closed over Entry", () => {
  const rows = closedTradeLabels({t:0,entryT:1,side:"BUY",entry:3556.78,sl:3556.78,initialSl:3551.07,breakevenT:2,exitT:3,exit:3556.78,exitReason:"Breakeven"});
  assert.deepEqual(rows.map(([name,price])=>[name,price]), [["Last BUY ENTRY · Closed · Breakeven",3556.78],["Initial SL",3551.07]]);
});
it("a trade closed away from entry keeps separate Entry, Initial SL and Closed labels", () => {
  const rows = closedTradeLabels({t:0,entryT:1,side:"SELL",entry:100,sl:95,initialSl:110,exitT:3,exit:95,exitReason:"Trailing stop"});
  assert.deepEqual(rows.map(([name,price])=>[name,price]), [["Last SELL ENTRY",100],["Initial SL",110],["Closed · Trailing stop",95]]);
});
it("a stop-out at the initial SL does not repeat the SL label", () => {
  const rows = closedTradeLabels({t:0,entryT:1,side:"BUY",entry:100,sl:90,exitT:3,exit:90,exitReason:"SL"});
  assert.deepEqual(rows.map(([name])=>name), ["Last BUY ENTRY","Closed · SL"]);
});
it("labels on nearly the same line are moved apart; distant ones stay above their line", () => {
  assert.deepEqual(stackLabelBaselines([100,300]), [95,295]);
  const near = stackLabelBaselines([100,102,101]);
  for (let i=0;i<near.length;i++) for (let j=i+1;j<near.length;j++) assert.ok(Math.abs(near[i]!-near[j]!)>=13, `${near}`);
});
