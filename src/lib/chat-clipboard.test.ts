import { test } from "node:test";
import assert from "node:assert/strict";
import { clipboardImages, hasClipboardImage } from "./chat-clipboard";
const transfer = (files: File[], items: { kind: string; type: string; getAsFile: () => File | null }[] = [], text = "") => ({ files, items, getData: () => text }) as unknown as DataTransfer;
test("pasted image files use the existing attachment path without duplication", async () => {
  const f = new File(["image"], "copied.png", { type: "image/png" });
  const data = transfer([f], [{ kind: "file", type: "image/png", getAsFile: () => f }]);
  assert.equal(hasClipboardImage(data), true);
  assert.deepEqual(await clipboardImages(data), [f]);
});
test("Copy image item payload works even when files is empty", async () => {
  const f = new File(["image"], "copy.webp", { type: "image/webp" });
  assert.deepEqual(await clipboardImages(transfer([], [{ kind: "file", type: "image/webp", getAsFile: () => f }])), [f]);
});
test("ordinary text paste is left alone", async () => {
  assert.equal(hasClipboardImage(transfer([], [], "hello")), false);
  assert.deepEqual(await clipboardImages(transfer([], [], "")), []);
});
