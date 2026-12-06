import { test } from "node:test";
import assert from "node:assert/strict";
import { getRelevantJenvuKnowledge } from "./ask-jenvu-knowledge.server";

test("the assistant is told Scam Protection is removed", () => {
  const k = getRelevantJenvuKnowledge("Where is Scam Protection?");
  assert.ok(k.includes("Scam Protection has been removed"));
});
