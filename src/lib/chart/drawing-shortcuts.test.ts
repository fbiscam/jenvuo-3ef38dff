import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { copyDrawings, pasteDrawings } from "./drawing-shortcuts";
import type { Drawing } from "./drawings";

const drawings: Drawing[] = ["a", "b", "c"].map((id) => ({ id, tool: "trend", color: "#ffffff", createdAt: 0, points: [{ t: 100, p: 200 }, { t: 200, p: 210 }] }));
describe("drawing clipboard", () => {
  it("copies all selected drawings without changing originals", () => {
    const copied = copyDrawings(drawings, ["a", "c"]);
    assert.deepEqual(copied.map((d) => d.id), ["a", "c"]);
    copied[0]!.points[0]!.p = 999;
    assert.equal(drawings[0]!.points[0]!.p, 200);
  });
  it("pastes multiple drawings with new ids and a visible anchor offset", () => {
    let id = 0;
    const pasted = pasteDrawings(copyDrawings(drawings, ["a", "b", "c"]), 900, 2, () => `new-${++id}`);
    assert.deepEqual(pasted.map((d) => d.id), ["new-1", "new-2", "new-3"]);
    assert.deepEqual(pasted[0]!.points, [{ t: 1900, p: 202 }, { t: 2000, p: 212 }]);
    assert.equal(drawings[0]!.points[0]!.t, 100);
  });
});