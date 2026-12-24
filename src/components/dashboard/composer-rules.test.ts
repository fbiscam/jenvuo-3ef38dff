import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { COMPOSER_MAX_LINES, hideImagesStudio, isCompactComposer, limitComposerWords } from "./composer-rules";

describe("approved composer limits", () => {
  it("keeps exactly 100 words and removes the 101st on paste", () => {
    const hundred = Array.from({ length: 100 }, (_, i) => `word${i}`).join(" ");
    assert.equal(limitComposerWords(`${hundred} extra words`), hundred);
  });
  it("preserves blank lines and spacing within the limit", () => {
    assert.equal(limitComposerWords("hello  world\n\n\n"), "hello  world\n\n\n");
  });
  it("hides Studio after three newlines and restores it below three", () => {
    assert.equal(hideImagesStudio("idea\n\n\n"), true);
    assert.equal(hideImagesStudio("idea\n\n"), false);
  });
  it("caps the visible text area at six lines", () => {
    assert.equal(COMPOSER_MAX_LINES, 6);
  });
});

describe("New Chat one-row pill", () => {
  it("stays one row for an empty or short single-line prompt", () => {
    assert.equal(isCompactComposer(""), true);
    assert.equal(isCompactComposer("Explain gold sessions"), true);
  });
  it("uses available width even after 36 characters", () => {
    assert.equal(isCompactComposer("x".repeat(37)), true);
    assert.equal(isCompactComposer("A longer sentence that still fits on a desktop screen"), true);
  });
  it("keeps explicit line breaks and attachments in expanded mode", () => {
    assert.equal(isCompactComposer("one\ntwo"), false);
    assert.equal(isCompactComposer("", 1), false);
  });
});
