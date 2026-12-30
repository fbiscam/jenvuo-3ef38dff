import assert from "node:assert/strict";
import { it } from "node:test";
import { exitAlertKey, exitNoticeText } from "./exit-alert";
import type { SwingEntryTrade } from "./swing-entry-history";

const trade = (over: Partial<SwingEntryTrade>): SwingEntryTrade => ({ side: "SELL", entryT: 1000, exitT: 5000, exitReason: "Fresh swing", exit: 3605.371, ...over } as SwingEntryTrade);

it("exit before SL alerts only within one candle of the reversal", () => {
  assert.equal(exitAlertKey(trade({}), 5000 + 1800_000 + 10, 1800_000), "1000:5000");
  assert.equal(exitAlertKey(trade({}), 5000 + 3 * 1800_000, 1800_000), null);
});
it("a plain SL hit is not an exit-now alert", () => {
  assert.equal(exitAlertKey(trade({ exitReason: "SL" }), 5000 + 1800_000 + 10, 1800_000), null);
});
it("chart notice and browser notification share one sentence", () => {
  assert.equal(exitNoticeText(trade({ exitTurn: { t: 5000, price: 3606, kind: "low" } })), "Exit SELL now at 3605.37: 1-candle turn");
  assert.equal(exitNoticeText(trade({ side: "BUY", exit: 1.08412 })), "Exit BUY now at 1.08412: fresh High shown");
});
