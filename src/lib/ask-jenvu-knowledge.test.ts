import { test } from "node:test";
import assert from "node:assert/strict";
import { getRelevantJenvuKnowledge } from "./ask-jenvu-knowledge.server";

test("the assistant is told Scam Protection is removed", () => {
  const k = getRelevantJenvuKnowledge("Where is Scam Protection?");
  assert.ok(k.includes("Scam Protection has been removed"));
});

 test("Terminal plans and paid news replace the retired product", () => {
  const k = getRelevantJenvuKnowledge("What are the prices, hours, news pairs and JX Bot access?");
  for (const fact of ["$29", "$49", "$79", "$10.00", "$20.00", "$35.00", "fixed allocation", "10", "18", "24", "Gold + Bitcoin", "JX Bot has been discontinued"]) assert.ok(k.includes(fact), fact);
 });
