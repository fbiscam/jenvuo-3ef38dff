import { it, mock } from "bun:test";
import assert from "node:assert/strict";
import { accountAccessFor, hasProductAccess } from "./account-access";
import { readAccountAccess } from "./account-access.server";
import { checkTerminalAccess } from "./terminal-access.server";
import { readTerminalAccess } from "./terminal-quota.server";
import { readNewsPairs } from "./news-access.server";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const userId = "admin-fixture";
function clientFor(isAdmin, roleError = false) {
  return {
    rpc: async (name, args) => {
      if (name === "has_role") {
        assert.deepEqual(args, { _user_id: userId, _role: "admin" });
        return { data: isAdmin, error: roleError ? { message: "unavailable" } : null };
      }
      if (name === "tick_terminal_strategy_usage") throw new Error("Admins must not consume limited allowance");
      return { data: null, error: null };
    },
    auth: { getUser: async () => ({ data: { user: { id: userId } } }) },
    from: (table) => {
      assert.equal(table, "user_subscriptions");
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({ data: null, error: null }),
      };
      return query;
    },
  };
}
const adminClient = clientFor(true);
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: adminClient }));

it("server-verified admins without a subscription bypass the dashboard plan gate", async () => {
  const access = await readAccountAccess(adminClient, userId);
  assert.equal(hasProductAccess(access), true);
  assert.equal(access.expired, false);
  assert.equal(access.endsAt, null);
  assert.equal(access.planActive, false); // Exemption must not invent a paid subscription.
});
it("regular Free and expired accounts retain the product lock", async () => {
  const access = await readAccountAccess(clientFor(false), userId);
  assert.equal(hasProductAccess(access), false);
  assert.equal(hasProductAccess(accountAccessFor({ plan_id: "ultra", status: "active", current_period_end: "2020-01-01" })), false);
});
it("a failed role lookup never grants admin access", async () => {
  await assert.rejects(() => readAccountAccess(clientFor(true, true), userId), /could not be checked/);
});
it("an admin without a subscription reaches the Terminal admin exemption", async () => {
  const access = await checkTerminalAccess(adminClient, userId, null);
  assert.equal(access.allowed, true);
  assert.equal(access.reason, "admin");
});
it("an admin without a subscription gets unlimited Terminal allowance", async () => {
  const access = await readTerminalAccess({ supabase: adminClient, userId }, true);
  assert.equal(access.allowed, true);
  assert.equal(access.secondsLeft, null);
});
it("an admin without a subscription retains News pair access", async () => {
  const pairs = await readNewsPairs({ supabase: adminClient, userId });
  assert.ok(pairs.length > 0);
});
it("an admin without a subscription is not rejected by the ID action plan gate", async () => {
  const { idActionBlock } = await import("./id-gate.server");
  assert.equal(await idActionBlock(userId), null);
});

it("dashboard boundary renders admin content but blocks an ordinary Free account", async () => {
  let access = await readAccountAccess(adminClient, userId);
  mock.module("@/lib/account-access.functions", () => ({ getAccountAccess: async () => access }));
  mock.module("@tanstack/react-start", () => ({ useServerFn: fn => fn }));
  mock.module("@tanstack/react-query", () => ({ useQuery: () => ({ data: access }) }));
  mock.module("@tanstack/react-router", () => ({ Link: ({ children }) => createElement("a", null, children) }));
  const { default: Boundary } = await import("../components/dashboard/SubscriptionAccessBoundary");
  const render = () => renderToString(createElement(Boundary, { userId, pathname: "/dashboard/chat", children: "Allowed dashboard content" }));
  assert.match(render(), /Allowed dashboard content/);
  assert.doesNotMatch(render(), /Choose an active plan/);
  access = accountAccessFor(null);
  assert.match(render(), /Choose an active plan/);
  assert.doesNotMatch(render(), /Allowed dashboard content/);
});