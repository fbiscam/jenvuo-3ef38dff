import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { newsBiasBasis, checkedBias, unclearBias } from "./news-bias";
import type { Release } from "./news-impact";

const now = Date.parse("2026-12-26T12:00:00Z");
const event: Release = { id: "current", event_key: "nfp", released_at: "2026-12-26T13:00:00Z", actual: null, forecast: 200, previous: 150 };
function past(move = -2): Release[] {
  return Array.from({ length: 6 }, (_, i) => ({ ...event, id: `past-${i}`, released_at: `2026-0${i + 1}-01T12:00:00Z`, actual: 200, forecast: 150, reactions: { gold: { base: 2000, t5: move, t15: move, t60: move, hi: 3, lo: -3 } } }));
}
describe("source-backed news direction", () => {
  it("uses forecast versus previous before release, never a premature actual", () => {
    const b = newsBiasBasis({ ...event, actual: 0 }, past(), ["XAUUSD"], now);
    assert.equal(b.stage, "expectation"); assert.equal(b.event.actual, null); assert.equal(b.delta, 50); assert.equal(b.evidence[0]?.supported, "DOWN");
  });
  it("uses actual versus forecast after release and refreshes the directional read", () => {
    const b = newsBiasBasis({ ...event, released_at: "2026-12-26T11:00:00Z", actual: 100 }, past(), ["XAUUSD"], now);
    assert.equal(b.stage, "released"); assert.equal(b.delta, -100); assert.equal(b.evidence[0]?.supported, "UNCLEAR");
  });
  it("does not invent missing, in-line or insufficient evidence", () => {
    for (const current of [{ ...event, forecast: null }, { ...event, forecast: 150 }, event]) {
      const b = newsBiasBasis(current, past().slice(0, 4), ["XAUUSD", "BTCUSD"], now);
      assert.ok(unclearBias(b).pairs.every(p => p.direction === "UNCLEAR"));
    }
  });
  it("excludes current and future releases from historical evidence", () => {
    const b = newsBiasBasis(event, [...past().slice(0, 4), { ...past()[0]!, id: event.id }, { ...past()[0]!, id: "future", released_at: "2027-01-01T12:00:00Z" }], ["XAUUSD"], now);
    assert.equal(b.evidence[0]?.stats.n, 4); assert.equal(b.evidence[0]?.supported, "UNCLEAR");
  });
  it("accepts only the evidenced pair direction, rejecting hallucinated opposite calls", () => {
    const b = newsBiasBasis(event, past(), ["XAUUSD"], now);
    assert.equal(checkedBias({ pairs: [{ pair: "XAUUSD", direction: "DOWN", reason: "Prior positive USD surprises moved Gold down." }] }, b).pairs[0]?.direction, "DOWN");
    assert.equal(checkedBias({ pairs: [{ pair: "XAUUSD", direction: "UP", reason: "Invented side" }] }, b).pairs[0]?.direction, "UNCLEAR");
  });
  it("keeps mixed reactions unclear and never borrows Gold reactions for Bitcoin", () => {
    const mixed = [...past(-2).slice(0, 3), ...past(2).slice(3)];
    const b = newsBiasBasis(event, mixed, ["XAUUSD", "BTCUSD"], now);
    assert.ok(b.evidence.every(e => e.supported === "UNCLEAR"));
  });
  it("refuses duplicate or unentitled AI pairs", () => {
    const b = newsBiasBasis(event, past(), ["XAUUSD"], now);
    assert.throws(() => checkedBias({ pairs: [{ pair: "EURUSD", direction: "UP", reason: "not entitled" }] }, b));
  });
  it("keeps a zero actual as a real released number", () => {
    const b = newsBiasBasis({ ...event, actual: 0, released_at: "2026-12-26T11:00:00Z" }, [], ["XAUUSD"], now);
    assert.equal(b.stage, "released"); assert.equal(b.delta, -200);
  });
});