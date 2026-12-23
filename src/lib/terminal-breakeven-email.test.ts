import { it } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { render } from "@react-email/render";
import { breakevenClaimAt, breakevenEmail, breakevenEmailEligible, ENTRY_STEP_MS, exitClaimAt, entryEmailEligible, exitEmailEligible } from "./terminal-entry-email";
import type { SwingEntryTrade } from "./chart/swing-entry-history";
import { template } from "./email-templates/terminal-breakeven";
const at = Date.parse("2026-12-23T10:00:00Z");
const trade: SwingEntryTrade = {t:at-ENTRY_STEP_MS,entryT:at,side:"BUY",entry:100,sl:100,initialSl:90,breakevenT:at+ENTRY_STEP_MS};
it("OFF stops all three trade email milestones",()=>{
  const exited={...trade,exitT:at+2*ENTRY_STEP_MS,exitReason:"Fresh swing" as const};
  const since=new Date(at).toISOString(), now=at+3*ENTRY_STEP_MS;
  assert.equal(entryEmailEligible(exited,false,since,now),false);
  assert.equal(breakevenEmailEligible(exited,false,since,now),false);
  assert.equal(exitEmailEligible(exited,false,since,now),false);
});
it("+1R email observes closed/live evidence and never backfills before opt-in",()=>{
  const since=new Date(at).toISOString();
  assert.equal(breakevenEmailEligible(trade,true,since,at+ENTRY_STEP_MS+1000),false);
  assert.equal(breakevenEmailEligible(trade,true,since,at+ENTRY_STEP_MS+1000,trade.breakevenT),true);
  assert.equal(breakevenEmailEligible(trade,true,since,at+2*ENTRY_STEP_MS),true);
  assert.equal(breakevenEmailEligible(trade,true,new Date(at+3*ENTRY_STEP_MS).toISOString(),at+2*ENTRY_STEP_MS),false);
  assert.equal(breakevenEmailEligible(trade,true,since,at+4*ENTRY_STEP_MS),false);
  assert.equal(breakevenEmailEligible({...trade,breakevenT:undefined},true,since,at+2*ENTRY_STEP_MS),false);
});
it("Breakeven claim stays unique and stable per trade",()=>{
  assert.notEqual(breakevenClaimAt(trade),new Date(trade.entryT).toISOString());
  assert.notEqual(breakevenClaimAt(trade),exitClaimAt({...trade,exitT:trade.entryT}));
  assert.equal(breakevenClaimAt({...trade,sl:trade.entry,partialClosePercent:70}),breakevenClaimAt(trade));
  assert.equal(breakevenClaimAt(trade),new Date(trade.breakevenT!+2000).toISOString());
});
it("switching ON during a long-running trade can receive a later +1R, not an earlier milestone",()=>{
  const later={...trade,breakevenT:at+4*ENTRY_STEP_MS};
  const enabledAt=new Date(at+3*ENTRY_STEP_MS).toISOString();
  assert.equal(breakevenEmailEligible(later,true,enabledAt,at+5*ENTRY_STEP_MS),true);
  assert.ok(Date.parse(breakevenClaimAt(later))>Date.parse(enabledAt));
  assert.equal(breakevenEmailEligible(trade,true,enabledAt,at+3*ENTRY_STEP_MS),false);
});
it("email contains exactly the 70/30 guidance, Entry SL and General opt-out",async()=>{
  const data=breakevenEmail(trade);
  assert.equal(data.partialClosePercent,70); assert.equal(data.remainingPercent,30); assert.equal(data.sl,"100.00");
  const html=(await render(createElement(template.component,data))).replace(/<!--.*?-->/gs,"");
  assert.match(html,/close 70%/); assert.match(html,/keep 30%/); assert.match(html,/Remaining SL:.*100\.00/);
  assert.match(html,/Turn trade emails off in General/); assert.equal(template.subject,"Breakeven");
});