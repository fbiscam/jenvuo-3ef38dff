import { describe, it as test } from "node:test";
import assert from "node:assert/strict";
import { tokensToUsd, getEffectiveDailyTokenLimit } from "./plan-entitlements";
import { PRICE_PER_MILLION } from "./model-catalog";
import { TOKEN_RATE_USD_PER_MILLION } from "./token-pricing";

describe("fixed customer token pricing", () => {
  test("one million actual tokens costs $9.99 in billing and catalogue", () => {
    assert.equal(TOKEN_RATE_USD_PER_MILLION, 9.99);
    assert.equal(PRICE_PER_MILLION, 9.99);
    assert.equal(tokensToUsd(1_000_000), 9.99);
    assert.ok(Math.abs(tokensToUsd(100_000) - 0.999) < 0.000001);
  });
  test("wallet quota uses $9.99 per million while preserving plan ceilings", () => {
    assert.equal(getEffectiveDailyTokenLimit("ultra", 9.99), 1_000_000);
    assert.equal(getEffectiveDailyTokenLimit("ultra", 1), 100_100);
    assert.equal(getEffectiveDailyTokenLimit("pro", 99.90), 4_000_000);
    assert.equal(getEffectiveDailyTokenLimit("ultra", 0), 0);
  });
});