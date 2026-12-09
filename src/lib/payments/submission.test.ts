import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { claimPaymentHash, markPaymentReview } from "./submission.server";

function database(error: { code: string } | null = null, found = true) {
  const filters: [string, unknown][] = [];
  const query = {
    update() { return query; },
    eq(key: string, value: unknown) { filters.push([key, value]); return query; },
    in(key: string, value: unknown) { filters.push([key, value]); return query; },
    select() { return query; },
    async maybeSingle() { return { data: found ? { id: "order" } : null, error }; },
    then(resolve: (value: { error: typeof error }) => unknown) { return Promise.resolve({ error }).then(resolve); },
  };
  return { from() { return query; }, filters };
}

describe("payment hash ownership", () => {
  it("refuses verification when the database rejects a duplicate hash", async () => {
    const result = await claimPaymentHash(database({ code: "23505" }), "order", "user", "hash");
    assert.equal(result.ok, false);
    if (!result.ok) assert.match(result.error, /already been used/);
  });
  it("only pending or review orders can claim a verification attempt", async () => {
    const db = database(null, false);
    assert.equal((await claimPaymentHash(db, "order", "user", "hash")).ok, false);
    assert.deepEqual(db.filters, [["id", "order"], ["user_id", "user"], ["status", ["pending", "needs_review"]]]);
  });
  it("a failed save never allows on-chain verification", async () => {
    assert.equal((await claimPaymentHash(database({ code: "network" }), "order", "user", "hash")).ok, false);
  });
  it("delayed results cannot overwrite final decisions or a newer hash", async () => {
    const db = database();
    await markPaymentReview(db, "order", "hash", { ok: false });
    assert.deepEqual(db.filters, [["id", "order"], ["tx_hash", "hash"], ["status", "verifying"]]);
  });
  it("a review write failure is not silently reported as saved", async () => {
    await assert.rejects(markPaymentReview(database({ code: "network" }), "order", "hash"), /Could not record verification/);
  });
});