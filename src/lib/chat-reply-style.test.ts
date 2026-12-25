import { it } from "node:test";
import assert from "node:assert/strict";
import { chatReplyStyle, wantsChatChoices } from "./chat-reply-style";

it("normal clarification and risk review do not enable choices", () => {
  assert.equal(wantsChatChoices("I want a logic and risk review"), false);
  assert.equal(wantsChatChoices("Explain risk in a simple paragraph"), false);
  assert.match(chatReplyStyle("Review my logic", 1200), /Do not add clickable choices/);
});
it("explicit quizzes and options can enable choices", () => {
  for (const prompt of ["Quiz me on trading", "Give me options", "Make an MCQ", "Ask a multiple-choice question"]) {
    assert.equal(wantsChatChoices(prompt), true);
  }
});
it("an explicit request without options keeps the quiz in plain text", () => {
  assert.equal(wantsChatChoices("Quiz me without options"), false);
  assert.equal(wantsChatChoices("Do not give options; explain in a paragraph"), false);
  assert.equal(wantsChatChoices("Quiz me, no clickable choices"), false);
});
it("Fast asks for a complete concise answer without changing the model or token budget", () => {
  assert.match(chatReplyStyle("Review risk", 1200), /complete the main point first/);
  assert.doesNotMatch(chatReplyStyle("Review risk", 2400), /150 words/);
});