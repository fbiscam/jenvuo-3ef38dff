/// <reference types="bun" />
import { describe, it, expect, mock } from "bun:test";
let paid = 0, claimed = 0, failed = false;
const rpcCalls: { name: string; args: unknown }[] = [];
const db = {
  from(table: string) {
    const q = {
      select() { return q; }, eq() { return q; }, not() { return q; },
      maybeSingle: async () => ({ error: failed ? {} : null, data: { code: "FIRST30", discount_pct: 30, first_purchase_only: true, active: true, starts_at: "2026-12-06T06:56:00Z", ends_at: null } }),
      then(resolve: (v: unknown) => unknown) { return Promise.resolve({ error: failed ? {} : null, count: table === "payment_orders" ? paid : claimed }).then(resolve); },
    };
    return q;
  },
  async rpc(name: string, args: unknown) { rpcCalls.push({ name, args }); return { error: failed ? {} : null }; },
};
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
const { quotePlanPurchase, claimPurchasePromo } = await import("../src/lib/purchase-promos.server");
describe("purchase offer server guard", () => {
  it("reads approved paid history and claims before returning the canonical discount", async () => {
    paid = claimed = 0;
    expect((await quotePlanPurchase("user", "ultra", " first30 ")).payUsd).toBe(139.3);
    paid = 1;
    expect((await quotePlanPurchase("user", "ultra", "FIRST30")).error).toContain("first paid plan");
    paid = 0; claimed = 1;
    expect((await quotePlanPurchase("user", "ultra", "FIRST30")).error).toContain("already used");
    claimed = 0;
  });
  it("a database error cannot silently allow a discount", async () => {
    failed = true;
    try { await expect(quotePlanPurchase("user", "pro", "FIRST30")).rejects.toThrow("temporarily unavailable"); }
    finally { failed = false; }
  });
  it("claim errors block activation; the atomic RPC receives only the stored order ID", async () => {
    await claimPurchasePromo("order-id");
    expect(rpcCalls.at(-1)).toEqual({ name: "claim_purchase_promo", args: { _order_id: "order-id" } });
    failed = true;
    try { await expect(claimPurchasePromo("order-id")).rejects.toThrow("manual review"); }
    finally { failed = false; }
  });
});
