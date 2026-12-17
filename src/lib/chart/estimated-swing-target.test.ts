import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estimatedSwingTarget } from "./estimated-swing-target";
import type { StructurePivot } from "../analysis/market-structure-evidence";
import type { SwingEntryTrade } from "./swing-entry-history";

const trade: SwingEntryTrade = { t: 20, entryT: 40, entry: 100, sl: 90, side: "BUY" };
const bars = [
  { t: 10, o: 100, h: 115, l: 85, c: 100 },
  { t: 20, o: 100, h: 102, l: 98, c: 100 },
  { t: 30, o: 100, h: 102, l: 98, c: 100 },
  { t: 40, o: 100, h: 103, l: 97, c: 100 },
  { t: 50, o: 100, h: 103, l: 97, c: 100 },
];
const p = (price: number, kind: "high" | "low" = "high", confirmedIndex = 2): StructurePivot =>
  ({ t: 10, index: 0, confirmedIndex, price, kind, label: kind === "high" ? "HH" : "LL" });
describe("estimated opposing swing liquidity target", () => {
  it("selects the nearest favorable confirmed high for BUY and low for SELL", () => {
    assert.equal(estimatedSwingTarget(trade, [p(115), p(110), p(95)], bars), 110);
    assert.equal(estimatedSwingTarget({ ...trade, side: "SELL", sl: 110 }, [p(85, "low"), p(90, "low"), p(105, "low")], bars), 90);
  });
  it("rejects levels confirmed only after entry and already swept levels", () => {
    assert.equal(estimatedSwingTarget(trade, [p(115, "high", 4)], bars), null);
    assert.equal(estimatedSwingTarget(trade, [p(102)], bars), null);
  });
  it("never fabricates a target or displays one for an exited trade", () => {
    assert.equal(estimatedSwingTarget(trade, [], bars), null);
    assert.equal(estimatedSwingTarget(null, [p(115)], bars), null);
    assert.equal(estimatedSwingTarget({ ...trade, exitT: 50 }, [p(115)], bars), null);
  });
  it("keeps the target reference when later candles touch it; target does not execute an exit", () => {
    assert.equal(estimatedSwingTarget(trade, [p(110)], [...bars, { t: 60, o: 100, h: 112, l: 99, c: 111 }]), 110);
    assert.equal(trade.exitT, undefined);
  });
});