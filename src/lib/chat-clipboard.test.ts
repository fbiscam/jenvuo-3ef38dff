import { test } from "node:test";
import assert from "node:assert/strict";
import { clipboardImages, hasClipboardImage, shouldPreventImagePaste } from "./chat-clipboard";
const transfer = (files: File[], items: { kind: string; type: string; getAsFile: () => File | null }[] = [], text = "", html = "") => ({ files, items, getData: (type: string) => type === "text/html" ? html : text }) as unknown as DataTransfer;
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
test("mixed web text and HTML image uses native text paste without fetching the image", async () => {
  const data = transfer([], [], "A paragraph with an icon", '<p>A paragraph with an icon<img src="https://blocked.example/icon.png"></p>');
  assert.equal(hasClipboardImage(data), false);
  assert.equal(shouldPreventImagePaste(data), false);
  assert.deepEqual(await clipboardImages(data), []);
});
test("text alongside an actual image file still attaches the file", async () => {
  const file = new File(["image"], "copied.png", { type: "image/png" });
  const data = transfer([file], [], "Keep this caption");
  assert.equal(hasClipboardImage(data), true);
  assert.equal(shouldPreventImagePaste(data), false);
  assert.deepEqual(await clipboardImages(data), [file]);
});
test("image-only HTML copies still enter the image attachment path", () => {
  const data = transfer([], [], "", '<img src="data:image/png;base64,AA==">');
  assert.equal(hasClipboardImage(data), true);
  assert.equal(shouldPreventImagePaste(data), true);
});
test("image-only file paste is handled as an attachment without a native duplicate", () => {
  assert.equal(shouldPreventImagePaste(transfer([new File(["image"], "copied.png", { type: "image/png" })])), true);
});
