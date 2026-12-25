import { it } from "node:test";
import assert from "node:assert/strict";
import { shortLunaReasoning } from "./text-budget";

it("Fast Luna reserves budget for the visible answer without raising the token cap", () => {
  assert.deepEqual(shortLunaReasoning("openai/gpt-6-luna", 1200), { reasoning: { effort: "none" } });
});
it("larger budgets and other selected models retain their existing reasoning settings", () => {
  assert.deepEqual(shortLunaReasoning("openai/gpt-6-luna", 4000), {});
  assert.deepEqual(shortLunaReasoning("openai/gpt-6-luna"), {});
  assert.deepEqual(shortLunaReasoning("openai/gpt-6-sol", 1200), {});
});