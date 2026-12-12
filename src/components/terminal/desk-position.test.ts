import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clampDeskOffset } from "./desk-position";

describe("Terminal Ask Jenvu position", () => {
  const viewport = { width: 1600, height: 740 };
  const panel = { width: 460, height: 560 };
  it("keeps the reference default 150px from the right and 80px from the bottom", () => {
    assert.deepEqual(clampDeskOffset({ x: 0, y: 0 }, viewport, panel), { x: 0, y: 0 });
  });
  it("allows dragging right and down without leaving the viewport", () => {
    assert.deepEqual(clampDeskOffset({ x: 500, y: 500 }, viewport, panel), { x: 142, y: 72 });
  });
  it("allows dragging left and up and keeps an 8px visible edge", () => {
    assert.deepEqual(clampDeskOffset({ x: -2000, y: -2000 }, viewport, panel), { x: -982, y: -92 });
  });
  it("preserves a user's valid dragged position when reopened", () => {
    assert.deepEqual(clampDeskOffset({ x: -80, y: 25 }, viewport, panel), { x: -80, y: 25 });
  });
});