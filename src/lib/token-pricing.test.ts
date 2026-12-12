import { describe, it as test } from "node:test";
import assert from "node:assert/strict";
import { tokensToUsd, getEffectiveDailyTokenLimit } from "./plan-entitlements";
import { PRICE_PER_MILLION } from "./model-catalog";
import { TOKEN_RATE_USD_PER_MILLION } from "./token-pricing";

describe("fixed customer token pricing", () => {
  test("one million actual tokens costs $9.57 in billing and catalogue", () => {
    assert.equal(TOKEN_RATE_USD_PER_MILLION, 9.57);
    assert.equal(PRICE_PER_MILLION, 9.57);
    assert.equal(tokensToUsd(1_000_000), 9.57);
    assert.ok(Math.abs(tokensToUsd(100_000) - 0.957) < 0.000001);
  });
  test("wallet quota uses $9.57 per million while preserving plan ceilings", () => {
    assert.equal(getEffectiveDailyTokenLimit("ultra", 9.57), 1_000_000);
    assert.equal(getEffectiveDailyTokenLimit("ultra", 1), 104_493);
    assert.equal(getEffectiveDailyTokenLimit("pro", 99.90), 2_500_000);
    assert.equal(getEffectiveDailyTokenLimit("ultra", 0), 0);
  });
});