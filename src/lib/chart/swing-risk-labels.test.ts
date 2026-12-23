import { it } from "node:test";
import assert from "node:assert/strict";
import { swingRiskLabels } from "./swing-risk-labels";

it("Breakeven replaces both overlapping Entry and SL labels", () => {
  assert.deepEqual(swingRiskLabels({t:0,entryT:1,side:"BUY",entry:100,sl:100,breakevenT:2}), [["Breakeven",100,"#16803c"]]);
});
it("Entry and SL stay separate before +1R", () => {
  assert.deepEqual(swingRiskLabels({t:0,entryT:1,side:"SELL",entry:100,sl:110}).map(([name,price])=>[name,price]), [["SELL ENTRY",100],["SL",110]]);
});