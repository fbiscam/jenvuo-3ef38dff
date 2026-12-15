import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { FRACTAL_RADIUS, extendLiveZigzag, visibleLiveSwings } from "./live-swings";

describe("immediate provisional turns", () => {
  it("defaults to ten-candle structure while still showing a forming HL immediately", () => {
    assert.equal(FRACTAL_RADIUS, 10);
    const closed = Array.from({ length: 35 }, (_, t) => ({ t, o: 100, h: 102, l: 90, c: 100 }));
    closed[33] = { t: 33, o: 102, h: 110, l: 101, c: 109 };
    closed[34] = { t: 34, o: 109, h: 109.5, l: 105, c: 108 };
    const history = [{ t: 20, index: 20, confirmedIndex: 30, price: 90, kind: "low" as const, label: "L" as const }];
    const forming = { t: 35, o: 108, h: 108.5, l: 104.8, c: 105 };
    const shown = visibleLiveSwings(closed, forming, undefined, history);
    const low = shown.live.find(p => p.kind === "low");
    assert.equal(low?.t, 35);
    assert.equal(low?.label, "HL");
    assert.equal(low?.onFormingCandle, true);
    assert.equal(low?.confirmIn, 10);
    assert.deepEqual(shown.confirmed, history);
  });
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
  it("keeps a confirmed LH when an HL separates it from the next high", () => {
    const history = [
      { t: 20, index: 20, confirmedIndex: 27, price: 90, kind: "low" as const, label: "LL" as const },
      { t: 30, index: 30, confirmedIndex: 37, price: 112, kind: "high" as const, label: "LH" as const },
    ];
    const live = [
      { t: 34, price: 95, kind: "low" as const, label: "HL" as const, onFormingCandle: false, barsAfter: 3, confirmIn: 4 },
      { t: 37, price: 113, kind: "high" as const, label: "HH" as const, onFormingCandle: true, barsAfter: 0, confirmIn: 7 },
    ];
    const shown = extendLiveZigzag(history, live);
    assert.deepEqual(shown.confirmed.map(p => p.t), [20, 30]);
    assert.deepEqual(shown.live.map(p => [p.kind, p.t, p.label]), [["low", 34, "HL"], ["high", 37, "HH"]]);
  });
  it("preserves an unconfirmed LH before an HL and labels the next high against it", () => {
    const closed = Array.from({ length: 38 }, (_, t) => ({ t, o: 100, h: 101, l: 99, c: 100 }));
    closed[10] = { t: 10, o: 100, h: 111, l: 99, c: 100 };
    closed[20] = { t: 20, o: 100, h: 101, l: 90, c: 100 };
    closed[30] = { t: 30, o: 100, h: 112, l: 99, c: 108 };
    closed[34] = { t: 34, o: 100, h: 101, l: 95, c: 100 };
    closed[37] = { t: 37, o: 100, h: 111.5, l: 99, c: 110 };
    const history = [
      { t: 10, index: 10, confirmedIndex: 17, price: 111, kind: "high" as const, label: "H" as const },
      { t: 20, index: 20, confirmedIndex: 27, price: 90, kind: "low" as const, label: "LL" as const },
    ];
    const shown = visibleLiveSwings(closed, null, 7, history);
    assert.deepEqual(shown.live.map(p => [p.kind, p.t, p.label]), [
      ["high", 30, "HH"],
      ["low", 34, "HL"],
      ["high", 37, "LH"],
    ]);
  });
  it("keeps a confirmed HL when an LH separates it from the next low", () => {
    const history = [
      { t: 20, index: 20, confirmedIndex: 27, price: 110, kind: "high" as const, label: "HH" as const },
      { t: 30, index: 30, confirmedIndex: 37, price: 88, kind: "low" as const, label: "HL" as const },
    ];
    const live = [
      { t: 34, price: 95, kind: "high" as const, label: "LH" as const, onFormingCandle: false, barsAfter: 3, confirmIn: 4 },
      { t: 37, price: 87, kind: "low" as const, label: "LL" as const, onFormingCandle: true, barsAfter: 0, confirmIn: 7 },
    ];
    const shown = extendLiveZigzag(history, live);
    assert.deepEqual(shown.confirmed.map(p => p.t), [20, 30]);
    assert.deepEqual(shown.live.map(p => [p.kind, p.t, p.label]), [["high", 34, "LH"], ["low", 37, "LL"]]);
  });
  it("preserves an unconfirmed HL before an LH and labels the next low against it", () => {
    const closed = Array.from({ length: 38 }, (_, t) => ({ t, o: 100, h: 101, l: 99, c: 100 }));
    closed[10] = { t: 10, o: 100, h: 101, l: 89, c: 100 };
    closed[20] = { t: 20, o: 100, h: 110, l: 99, c: 100 };
    closed[30] = { t: 30, o: 100, h: 101, l: 88, c: 92 };
    closed[34] = { t: 34, o: 100, h: 105, l: 99, c: 100 };
    closed[37] = { t: 37, o: 100, h: 101, l: 88.5, c: 90 };
    const history = [
      { t: 10, index: 10, confirmedIndex: 17, price: 89, kind: "low" as const, label: "L" as const },
      { t: 20, index: 20, confirmedIndex: 27, price: 110, kind: "high" as const, label: "HH" as const },
    ];
    const shown = visibleLiveSwings(closed, null, 7, history);
    assert.deepEqual(shown.live.map(p => [p.kind, p.t, p.label]), [
      ["low", 30, "LL"],
      ["high", 34, "LH"],
      ["low", 37, "HL"],
    ]);
  });
});