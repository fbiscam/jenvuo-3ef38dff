import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { combinedEntryEmail, entryEmailEligible, exitClaimAt, exitEmail, exitEmailEligible, ENTRY_STEP_MS } from "./terminal-entry-email";
import { template as exitTemplate } from "./email-templates/terminal-exit";
import { exitAlertKey, shouldSoundExit } from "./chart/exit-alert";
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
    assert.match(message.tp, /fresh opposite swing/);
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
    assert.match(html, /Turn trade emails off in General/);
  });
  it("exit email goes only for a fresh-swing exit that closed after opt-in", () => {
    const exited: SwingEntryTrade = { ...trade, exitT: at + 2 * ENTRY_STEP_MS, exit: 121.5, exitReason: "Fresh swing" };
    const on = new Date(at).toISOString();
    assert.equal(exitEmailEligible(exited, true, on, at + 3 * ENTRY_STEP_MS), true);
    assert.equal(exitEmailEligible(exited, false, on, at + 3 * ENTRY_STEP_MS), false);
    assert.equal(exitEmailEligible(exited, true, on, at + 3 * ENTRY_STEP_MS - 1), false);
    assert.equal(exitEmailEligible(exited, true, on, at + 6 * ENTRY_STEP_MS), false);
    assert.equal(exitEmailEligible({ ...exited, exitReason: "SL" }, true, on, at + 3 * ENTRY_STEP_MS), false);
    assert.equal(exitEmailEligible(trade, true, on, at + 3 * ENTRY_STEP_MS), false);
    assert.notEqual(exitClaimAt(exited), new Date(exited.exitT!).toISOString());
  });
  it("exit email shows exit, entry, SL and the result in points", async () => {
    const data = exitEmail({ ...trade, exitT: at + 2 * ENTRY_STEP_MS, exit: 121.5, exitReason: "Fresh swing" });
    assert.equal(data.exit, "121.50"); assert.equal(data.points, "16.50");
    assert.equal(data.exitAt, new Date(at + 3 * ENTRY_STEP_MS).toISOString());
    assert.equal(exitEmail({ ...trade, side: "SELL", exitT: at, exit: 100, exitReason: "Fresh swing" }).points, "5.00");
    const html = (await render(createElement(exitTemplate.component, data))).replace(/<!--.*?-->/gs, "");
    assert.match(html, /Exit BUY/); assert.match(html, /121\.50/); assert.match(html, /16\.50.*price points/);
  });
  it("prepared exit email accepts a first forming label immediately and preserves opt-in", () => {
    const exited: SwingEntryTrade = { ...trade, exitT: at + 2 * ENTRY_STEP_MS, exit: 121.5, exitReason: "Fresh swing", exitOnForming: true };
    const now = at + 2 * ENTRY_STEP_MS + 1000;
    assert.equal(exitEmailEligible(exited, true, new Date(at).toISOString(), now), true);
    assert.equal(exitEmailEligible(exited, false, new Date(at).toISOString(), now), false);
    assert.equal(exitEmailEligible(exited, true, new Date(now + 1).toISOString(), now), false);
    assert.equal(exitEmail(exited).exitAt, new Date(exited.exitT!).toISOString());
  });
  it("a forming swing exit can sound immediately without waiting for close, but never repeats", () => {
    const exited: SwingEntryTrade = { ...trade, exitT: at, exit: 121.5, exitReason: "Fresh swing", exitOnForming: true };
    const key = exitAlertKey(exited, at + 1000, ENTRY_STEP_MS);
    assert.notEqual(key, null); assert.equal(shouldSoundExit(null, key), true);
    assert.equal(shouldSoundExit(key, key), false); assert.equal(shouldSoundExit(undefined, key), false);
  });
  it("Terminal sound plays only for a new fresh-swing exit seen while the chart is open", () => {
    const exited: SwingEntryTrade = { ...trade, exitT: at, exit: 121.5, exitReason: "Fresh swing" };
    const key = exitAlertKey(exited, at + ENTRY_STEP_MS + 1000, ENTRY_STEP_MS);
    assert.ok(key);
    assert.equal(exitAlertKey(exited, at + 3 * ENTRY_STEP_MS, ENTRY_STEP_MS), null);
    assert.equal(exitAlertKey({ ...exited, exitReason: "SL" }, at + ENTRY_STEP_MS + 1000, ENTRY_STEP_MS), null);
    assert.equal(exitAlertKey(trade, at + ENTRY_STEP_MS + 1000, ENTRY_STEP_MS), null);
    assert.equal(shouldSoundExit(undefined, key), false);
    assert.equal(shouldSoundExit(null, key), true);
    assert.equal(shouldSoundExit(key, key), false);
    assert.equal(shouldSoundExit(key, null), false);
  });
});
it("30M entry time and original SL survive breakeven",()=>{assert.equal(ENTRY_STEP_MS,1800000);assert.equal(combinedEntryEmail({...trade,initialSl:92,sl:105}).sl,"92.00");assert.equal(combinedEntryEmail(trade).confirmedAt,new Date(at+1800000).toISOString());});
it("a newly confirmed opposite entry emails the previous trade exit, never a fixed TP",()=>{
  const exited: SwingEntryTrade = {...trade,exitT:at+ENTRY_STEP_MS,exit:110,exitReason:"Opposite entry"};
  assert.equal(exitEmailEligible(exited,true,new Date(at).toISOString(),at+2*ENTRY_STEP_MS),true);
  assert.equal(exitEmailEligible(exited,false,new Date(at).toISOString(),at+2*ENTRY_STEP_MS),false);
  assert.equal(exitEmail(exited).swing,"confirmed opposite PA/Sweep entry");
});

it("exit email names the exact opposite swing when the chart knows it",()=>{
  const exited: SwingEntryTrade = {...trade,exitT:at+ENTRY_STEP_MS,exit:110,exitReason:"Fresh swing"};
  assert.equal(exitEmail({...exited,exitSwing:"LH"}).swing,"fresh LH swing high");
  assert.equal(exitEmail({...exited,exitSwing:"LH"}).label,"LH swing");
  assert.equal(exitEmail({...exited,side:"SELL",exitSwing:"HL"}).swing,"fresh HL swing low");
  assert.equal(exitEmail(exited).swing,"fresh swing high (HH / LH)");
  assert.equal(exitEmail(exited).label,"opposite swing");
  assert.equal(exitTemplate.subject({side:"BUY",exit:"110.00",label:"LH swing"}),"XAU/USD 30M · Exit BUY at 110.00 · LH swing");
});
