import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { combinedEntryEmail, entryEmailEligible, ENTRY_STEP_MS } from "./terminal-entry-email";
import type { SwingEntryTrade } from "./chart/swing-entry-history";
import { createElement } from "react";
import { render } from "@react-email/render";
import { template } from "./email-templates/terminal-entry";

const at = Date.parse("2026-12-11T12:00:00Z");
const trade: SwingEntryTrade = { t: at - 3 * ENTRY_STEP_MS, entryT: at, side: "BUY", entry: 105, sl: 92 };
describe("optional combined Terminal entry emails", () => {
  it("OFF and missing opt-in never send", () => {
    assert.equal(entryEmailEligible(trade, false, new Date(at).toISOString(), at + ENTRY_STEP_MS), false);
    assert.equal(entryEmailEligible(trade, true, null, at + ENTRY_STEP_MS), false);
  });
  it("only a closed entry after opt-in is eligible", () => {
    assert.equal(entryEmailEligible(trade, true, new Date(at).toISOString(), at + ENTRY_STEP_MS - 1), false);
    assert.equal(entryEmailEligible(trade, true, new Date(at).toISOString(), at + ENTRY_STEP_MS), true);
    assert.equal(entryEmailEligible(trade, true, new Date(at + ENTRY_STEP_MS + 1).toISOString(), at + ENTRY_STEP_MS + 2), false);
  });
  it("activation and repeated scans do not backfill stale entries", () => {
    assert.equal(entryEmailEligible(trade, true, new Date(at).toISOString(), at + 3 * ENTRY_STEP_MS), false);
  });
  it("one message contains the new Entry/SL and old opposite exit in points", () => {
    const old: SwingEntryTrade = { ...trade, entryT: at - ENTRY_STEP_MS, side: "SELL", entry: 120, sl: 125, exitT: at, exit: 105, exitReason: "Opposite entry" };
    const message = combinedEntryEmail(trade, old);
    assert.equal(message.entry, "105.00");
    assert.equal(message.sl, "92.00");
    assert.equal(message.previous?.points, "15.00");
    assert.equal(message.previous?.exit, "105.00");
    assert.equal(message.previous?.time, new Date(at + ENTRY_STEP_MS).toISOString());
  });
  it("a stopped previous trade keeps its actual signal stop, never the next entry", () => {
    const old: SwingEntryTrade = { ...trade, entryT: at - 2 * ENTRY_STEP_MS, entry: 100, sl: 92, exitT: at - ENTRY_STEP_MS, exit: 90, exitReason: "SL" };
    const message = combinedEntryEmail(trade, old);
    assert.equal(message.previous?.exit, "90.00");
    assert.equal(message.previous?.points, "-10.00");
    assert.equal(message.previous?.reason, "SL");
  });
  it("first entry has no invented previous exit or fixed TP", () => {
    const message = combinedEntryEmail(trade);
    assert.equal(message.previous, null);
    assert.match(message.tp, /Entry-to-entry/);
    assert.match(message.tp, /No fixed TP price/);
  });
  it("renders one combined message with new levels and the previous exit", async () => {
    const old: SwingEntryTrade = { ...trade, side: "SELL", entry: 120, exitT: at, exit: 105, exitReason: "Opposite entry" };
    const html = (await render(createElement(template.component, combinedEntryEmail(trade, old)))).replace(/<!--.*?-->/gs, "");
    assert.match(html, /New BUY entry/);
    assert.match(html, /SL:.*92\.00/);
    assert.match(html, /Previous signal trade/);
    assert.match(html, /15\.00.*price points/);
    assert.match(html, /No fixed TP price/);
    assert.match(html, /Turn entry emails off in General Settings/);
  });
});