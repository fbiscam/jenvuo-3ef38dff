import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { visibleLiveSwings } from "./live-swings";

describe("immediate provisional turns", () => {
  it("shows an HL inside the previous seven-candle range before confirmation", () => {
    const closed = Array.from({ length: 30 }, (_, t) => ({ t, o: 100, h: 102, l: 90, c: 100 }));
    closed[28] = { t: 28, o: 102, h: 110, l: 101, c: 109 };
    closed[29] = { t: 29, o: 109, h: 109.5, l: 105, c: 108 };
    const history = [{ t: 20, index: 20, confirmedIndex: 27, price: 90, kind: "low" as const, label: "L" as const }];
    const forming = { t: 30, o: 108, h: 108.5, l: 104.8, c: 105 };
    const shown = visibleLiveSwings(closed, forming, 7, history);
    const low = shown.live.find(p => p.kind === "low");
    assert.equal(low?.t, 30); assert.equal(low?.label, "HL");
    assert.equal(low?.onFormingCandle, true); assert.equal(low?.confirmIn, 7);
    assert.equal(shown.confirmed[0]?.t, 20);
  });
  it("shows an LH on a small bounce and moves only the provisional endpoint", () => {
    const closed = Array.from({ length: 30 }, (_, t) => ({ t, o: 100, h: 110, l: 98, c: 100 }));
    closed[28] = { t: 28, o: 98, h: 99, l: 90, c: 91 };
    closed[29] = { t: 29, o: 91, h: 95, l: 90.5, c: 94 };
    const history = [{ t: 20, index: 20, confirmedIndex: 27, price: 110, kind: "high" as const, label: "H" as const }];
    const forming = { t: 30, o: 94, h: 95.2, l: 93, c: 95 };
    const shown = visibleLiveSwings(closed, forming, 7, history);
    assert.equal(shown.live.find(p => p.kind === "high")?.t, 30);
    assert.equal(shown.live.find(p => p.kind === "high")?.label, "LH");
    const moved = visibleLiveSwings(closed, { ...forming, h: 96 }, 7, history);
    assert.equal(moved.live.find(p => p.kind === "high")?.price, 96);
    assert.deepEqual(moved.confirmed, history);
  });
});