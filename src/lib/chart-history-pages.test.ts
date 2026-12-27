import { describe, it } from "node:test";
import { expect } from "./chart/test-expect";
import { backwardHistoryPages } from "./chart-history-pages";

const range = (start: number, count: number) => Array.from({ length: count }, (_, i) => start + i);
describe("parallel chart history", () => {
  it("starts three older pages together and preserves chronological candles", async () => {
    let active = 0;
    let maximum = 0;
    const rows = await backwardHistoryPages({
      first: range(3001, 1000), limit: 4000, step: 1,
      oldest: n => n, nextEnd: n => n - 1,
      load: async (end, count) => {
        active++; maximum = Math.max(maximum, active);
        await Promise.resolve(); active--;
        return range(end - count + 1, count);
      },
    });
    expect(maximum).toBe(3);
    expect(rows).toEqual(range(1, 4000));
  });
  it("repairs speculative cursors when sparse history changes the actual oldest candle", async () => {
    const calls: number[] = [];
    const rows = await backwardHistoryPages({
      first: range(3001, 1000), limit: 3000, step: 1,
      oldest: n => n, nextEnd: n => n - 1,
      load: async (end, count) => {
        calls.push(end);
        return end === 3000 ? range(1001, 1000) : range(end - count + 1, count);
      },
    });
    expect(calls).toEqual([3000, 2000, 1000]);
    expect(rows).toEqual([...range(1, 2000), ...range(3001, 1000)]);
  });
  it("keeps valid recent history when an older page fails", async () => {
    const first = range(1001, 1000);
    expect(await backwardHistoryPages({
      first, limit: 2000, step: 1, oldest: n => n, nextEnd: n => n - 1,
      load: async () => { throw new Error("feed unavailable"); },
    })).toEqual(first);
  });
  it("does not request older candles when the requested history is already present", async () => {
    let calls = 0;
    const first = range(1, 1000);
    expect(await backwardHistoryPages({
      first, limit: 1000, step: 1, oldest: n => n, nextEnd: n => n - 1,
      load: async () => { calls++; return []; },
    })).toEqual(first);
    expect(calls).toBe(0);
  });
  it("handles Binance millisecond cursors without refetching speculative pages", async () => {
    const step = 60_000;
    const calls: number[] = [];
    const first = range(3001, 1000).map(n => n * step);
    const rows = await backwardHistoryPages({
      first, limit: 4000, step, oldest: n => n, nextEnd: n => n - 1,
      load: async (end, count) => {
        calls.push(end);
        const last = Math.floor(end / step);
        return range(last - count + 1, count).map(n => n * step);
      },
    });
    expect(rows).toEqual(range(1, 4000).map(n => n * step));
    expect(calls.length).toBe(3);
  });
});