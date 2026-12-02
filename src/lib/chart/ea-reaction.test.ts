import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateEaReaction, EA_REACTION_BARS, type ReactionBar } from "./ea-reaction";

const b = (t: number, o: number, h: number, l: number, c: number): ReactionBar => ({ t, o, h, l, c });
const base = Array.from({ length: 16 }, (_, t) => b(t, 100, 101, 99, 100));
const swing = b(16, 102.6, 103, 100, 100.8);
const pause = b(17, 100.8, 101, 100.2, 100.7);
const move = b(18, 100.7, 100.8, 99, 99.5);

describe("EA two-closed-candle reaction parity", () => {
  it("uses exactly two reactions and allows Candle-2 engulfing after no Candle-1 confluence", () => {
    assert.equal(EA_REACTION_BARS, 2);
    const first = evaluateEaReaction([...base, swing, pause], 16, "high");
    assert.equal(first.pa, "none");
    assert.equal(first.sweep, 0);
    assert.equal(first.expired, false);
    const second = evaluateEaReaction([...base, swing, pause, move], 16, "high");
    assert.equal(second.pa, "engulfing");
    assert.equal(second.sweep, 1);
    assert.equal(second.reaction, 2);
  });
  it("cancels Candle-2 confirmation when its wick retakes the original extreme", () => {
    const result = evaluateEaReaction([...base, swing, pause, { ...move, h: 103 }], 16, "high");
    assert.equal(result.pa, "none");
    assert.equal(result.sweep, 0);
    assert.equal(result.expired, true);
  });
  it("does not use Candle 3 to revive an expired reaction", () => {
    const result = evaluateEaReaction([...base, swing, pause, { ...pause, t: 18 }, { ...move, t: 19 }], 16, "high");
    assert.equal(result.reaction, 0);
    assert.equal(result.pa, "none");
    assert.equal(result.sweep, 0);
    assert.equal(result.expired, true);
  });
  it("freezes first confirmation rather than emit a second one or repaint later", () => {
    const first = evaluateEaReaction([...base, swing, move], 16, "high");
    assert.equal(first.reaction, 1);
    assert.deepEqual(evaluateEaReaction([...base, swing, move, b(19, 99.5, 110, 98, 109)], 16, "high"), first);
  });
});