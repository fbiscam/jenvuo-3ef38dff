import { describe, it } from "node:test";
import { expect } from "./test-expect";
import { strongSwingKeys } from "./swing-strength";

const bars = Array.from({ length: 30 }, (_, k) => ({ t: k, o: 100, h: 101, l: 99, c: 100 })); // ATR = 2

describe("strongSwingKeys", () => {
  it("keeps a high 1.2+ ATR above the previous low", () => {
    const s = strongSwingKeys(bars, [{ t: 10, price: 99, kind: "low" }, { t: 20, price: 101.4, kind: "high" }]);
    expect(s.has("high:20")).toBe(true);
  });
  it("drops a small choppy high under 1.2 ATR", () => {
    const s = strongSwingKeys(bars, [{ t: 10, price: 99, kind: "low" }, { t: 20, price: 101.3, kind: "high" }]);
    expect(s.has("high:20")).toBe(false);
  });
});
