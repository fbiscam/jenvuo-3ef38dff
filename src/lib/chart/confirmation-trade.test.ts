import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { confirmationTrade } from "./confirmation-trade";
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

describe("confirmation entry Candle 2 stop", () => {
  it("SELL uses the candle immediately after High, not the swing or confirming candle", () => {
    const trade = confirmationTrade(rows, [anchor], []);
    assert.equal(trade?.entry, 98);
    assert.equal(trade?.sl, 106);
  });
  it("BUY uses the candle immediately after Low", () => {
    const trade = confirmationTrade(mirror(rows), [buy], []);
    assert.equal(trade?.entry, 102);
    assert.equal(trade?.sl, 94);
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
    const bad = rows.map(b => b.t === 3000 ? { ...b, h: 108, c: 107 } : b);
    assert.equal(confirmationTrade(bad, [anchor], []), null);
    assert.equal(confirmationTrade(mirror(bad), [buy], []), null);
  });
  it("hits the frozen Candle 2 stop before a later swing or new entry", () => {
    const later = { t: 4000, o: 100, h: 107, l: 99, c: 103 };
    const sell = confirmationTrade([...rows, later], [anchor], []);
    const long = confirmationTrade(mirror([...rows, later]), [buy], []);
    assert.equal(sell?.exitReason, "SL"); assert.equal(sell?.exit, 106);
    assert.equal(long?.exitReason, "SL"); assert.equal(long?.exit, 94);
  });
  it("hides risk levels at a newly displayed opposite swing", () => {
    const forming = { t: 4000, o: 98, h: 100, l: 96, c: 99 };
    const trade = confirmationTrade(rows, [anchor], [{ t: 3500, kind: "low" }], forming);
    assert.equal(trade?.exitReason, "Fresh swing"); assert.equal(trade?.exit, 99);
  });
});