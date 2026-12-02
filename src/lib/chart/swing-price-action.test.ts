import { describe, it } from "node:test";
import { expect } from "./test-expect";
import { classifySwingPriceAction } from "./swing-price-action";

const bar = (t: number, o: number, h: number, l: number, c: number) => ({ t, o, h, l, c });
const base = Array.from({ length: 16 }, (_, k) => bar(k - 1, 100, 101, 99, 100));

describe("swing price action", () => {
  it("flags a pin rejection at a high with sellers in control", () => {
    const bars = [...base, bar(15, 100, 106, 99.8, 100.2), bar(16, 100.2, 100.4, 98, 98.2)];
    const pa = classifySwingPriceAction(bars, 16, "high", 30);
    expect(pa.pattern).toBe("pin");
    expect(pa.reacted).toBe(true);
    expect(pa.control).toBe("sellers");
  });
  it("flags a bullish engulfing at a low", () => {
    const bars = [...base, bar(15, 100, 100.2, 98, 98.5), bar(16, 98.4, 102, 98.3, 101.8)];
    const pa = classifySwingPriceAction(bars, 16, "low", 70);
    expect(pa.pattern).toBe("engulfing");
    expect(pa.reacted).toBe(true);
  });
  it("waits when no candle has closed after the swing", () => {
    const bars = [...base, bar(15, 100, 102, 99.5, 101.5)];
    expect(classifySwingPriceAction(bars, 16, "high", 50).pattern).toBe("pending");
  });
  it("keeps waiting until all reaction candles have closed", () => {
    const bars = [...base, bar(15, 100, 102, 99.5, 101.5), bar(16, 101.5, 101.8, 100.8, 101.2)];
    expect(classifySwingPriceAction(bars, 16, "high", 50).pattern).toBe("pending");
  });
  it("reports no reaction when price stays balanced", () => {
    const flat = (t: number) => bar(t, 101.5, 101.8, 100.8, 101.2);
    const bars = [...base, bar(15, 100, 102, 99.5, 101.5), flat(16), flat(17), flat(18)];
    const pa = classifySwingPriceAction(bars, 16, "high", 50);
    expect(pa.pattern).toBe("none");
    expect(pa.reacted).toBe(false);
  });
  it("does not flip a settled verdict when later candles close", () => {
    const flat = (t: number) => bar(t, 101.5, 101.8, 100.8, 101.2);
    const bars = [...base, bar(15, 100, 102, 99.5, 101.5), flat(16), flat(17), flat(18)];
    const before = classifySwingPriceAction(bars, 16, "high", 50).pattern;
    const later = classifySwingPriceAction([...bars, bar(19, 101, 101, 90, 90)], 16, "high", 50).pattern;
    expect(later).toBe(before);
  });
});
