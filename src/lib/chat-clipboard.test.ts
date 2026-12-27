import { test, expect } from "bun:test";
import { clipboardImages, hasClipboardImage } from "./chat-clipboard";
const transfer = (files: File[], items: { kind: string; type: string; getAsFile: () => File | null }[] = [], text = "") => ({ files, items, getData: () => text }) as unknown as DataTransfer;
test("pasted image files use the existing attachment path without duplication", async () => {
  const f = new File(["image"], "copied.png", { type: "image/png" });
  const data = transfer([f], [{ kind: "file", type: "image/png", getAsFile: () => f }]);
  expect(hasClipboardImage(data)).toBe(true);
  expect(await clipboardImages(data)).toEqual([f]);
});
test("Copy image item payload works even when files is empty", async () => {
  const f = new File(["image"], "copy.webp", { type: "image/webp" });
  expect(await clipboardImages(transfer([], [{ kind: "file", type: "image/webp", getAsFile: () => f }]))).toEqual([f]);
});
test("ordinary text paste is left alone", async () => {
  expect(hasClipboardImage(transfer([], [], "hello"))).toBe(false);
  expect(await clipboardImages(transfer([], [], ""))).toEqual([]);
});
