import { test } from "node:test";
import assert from "node:assert/strict";
import { getRelevantJenvuKnowledge } from "./ask-jenvu-knowledge.server";

test("the assistant is told Scam Protection is removed", () => {
  const k = getRelevantJenvuKnowledge("Where is Scam Protection?");
  assert.ok(k.includes("Scam Protection has been removed"));
});

 test("Terminal plans and paid news replace the retired product", () => {
  const k = getRelevantJenvuKnowledge("What are the prices, hours, news pairs and JX Bot access?");
  for (const fact of ["$199", "$47", "fixed allocation", "24/7", "Gold + Bitcoin", "JX Bot (JX V4.09) is available"]) assert.ok(k.includes(fact), fact);
 });

test("Founding facts state single plan and closed applications",()=>{const k=getRelevantJenvuKnowledge("Founding program");assert.ok(k.includes("one Terminal plan"));assert.ok(k.includes("new Founding applications are currently closed"));assert.ok(!k.includes("Founding Pro $10"));});
