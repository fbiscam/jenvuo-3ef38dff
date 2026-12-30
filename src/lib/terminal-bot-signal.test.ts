import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BOT_ENTRY_MAX_AGE_MS, BOT_SIGNAL_FRESH_MS, botSignalResponse, botSignalSnapshot } from "./terminal-bot-signal";
import type { SwingEntryTrade } from "./chart/swing-entry-history";

/** Every expected field equals the actual one. */
const match = (actual: object, expected: Record<string, unknown>) => {
  for (const [key, value] of Object.entries(expected)) assert.equal((actual as Record<string, unknown>)[key], value, key);
};

// Wednesday 30 Dec 2026 16:00 PKT (11:00 UTC) candle: outside both Gold pauses.
const entryT = Date.UTC(2026, 11, 30, 11, 0);
const closedAt = entryT + 30 * 60_000;
const buy: SwingEntryTrade = { t: entryT, entryT, side: "BUY", entry: 3555.29, sl: 3547.47 };

describe("MT5 copier signal", () => {
  it("lets a fresh allowed entry open", () => {
    const now = closedAt + 60_000;
    const snap = botSignalSnapshot([buy], now, []);
    const res = botSignalResponse("pro", snap, now - 20_000, now);
    match(res, { valid: true, fresh: true, has_signal: true, side: "BUY", entry: 3555.29, sl: 3547.47, open: true, enter: true });
  });

  it("never opens an entry confirmed in the 12–3 PM PKT Gold pause", () => {
    const pausedT = Date.UTC(2026, 11, 30, 7, 0); // 12:00 PKT candle, closes 12:30 PKT
    const now = pausedT + 31 * 60_000;
    const snap = botSignalSnapshot([{ ...buy, t: pausedT, entryT: pausedT }], now, []);
    assert.equal(botSignalResponse("pro", snap, now, now).enter, false);
  });

  it("blocks entries around high-impact USD news and when the calendar is unknown", () => {
    const now = closedAt + 60_000;
    const news = [{ country: "USD", impact: "High", date: new Date(closedAt + 20 * 60_000).toISOString(), title: "CPI" }] as never;
    assert.equal(botSignalResponse("pro", botSignalSnapshot([buy], now, news), now, now).enter, false);
    assert.equal(botSignalResponse("pro", botSignalSnapshot([buy], now, null), now, now).enter, false);
  });

  it("does not open a late, stale or already closed signal", () => {
    const late = closedAt + BOT_ENTRY_MAX_AGE_MS + 1000;
    assert.equal(botSignalResponse("pro", botSignalSnapshot([buy], late, []), late, late).enter, false);
    const now = closedAt + 60_000;
    const snap = botSignalSnapshot([buy], now, []);
    match(botSignalResponse("pro", snap, now - BOT_SIGNAL_FRESH_MS - 1, now), { fresh: false, enter: false });
    const closed = botSignalSnapshot([{ ...buy, exitT: entryT + 1, exit: 3547.47, exitReason: "SL" }], now, []);
    match(botSignalResponse("pro", closed, now, now), { open: false, enter: false, exit_reason: "SL" });
  });

  it("reports the stepped stop and uses only the latest trade", () => {
    const now = closedAt + 60_000;
    const older: SwingEntryTrade = { ...buy, t: entryT - 3600_000, entryT: entryT - 3600_000, side: "SELL", exitT: entryT, exitReason: "Opposite entry" };
    const trailed: SwingEntryTrade = { ...buy, initialSl: 3547.47, sl: 3555.29, breakevenT: entryT, lockedR: 0 };
    const res = botSignalResponse("pro", botSignalSnapshot([older, trailed], now, []), now, now);
    match(res, { sig_id: entryT / 1000, side: "BUY", sl: 3547.47, stop: 3555.29, r1: true });
    match(botSignalResponse("pro", null, now, now), { has_signal: false, enter: false });
  });
});
