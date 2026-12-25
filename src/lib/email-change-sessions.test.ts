import { it } from "node:test";
import assert from "node:assert/strict";
import { revokeEmailChangeSessions } from "./email-change-sessions.server";
it("verified owner's session revokes all their sessions", async () => {
  let revoked = false;
  const auth = { getUser: async () => ({ data: { user: { id: "owner" } }, error: null }), admin: { signOut: async (_token: string, scope: "global") => { assert.equal(scope, "global"); revoked = true; return { error: null }; } } };
  assert.equal(await revokeEmailChangeSessions(auth, "test-token", "owner"), true); assert.equal(revoked, true);
});
it("another account or absent session cannot trigger global revocation", async () => {
  let calls = 0;
  const auth = { getUser: async () => ({ data: { user: { id: "other" } }, error: null }), admin: { signOut: async () => { calls++; return { error: null }; } } };
  assert.equal(await revokeEmailChangeSessions(auth, "test-token", "owner"), false);
  assert.equal(await revokeEmailChangeSessions(auth, undefined, "owner"), false); assert.equal(calls, 0);
});
it("failed revocation is not reported as success", async () => {
  const auth = { getUser: async () => ({ data: { user: { id: "owner" } }, error: null }), admin: { signOut: async () => ({ error: new Error("failed") }) } };
  assert.equal(await revokeEmailChangeSessions(auth, "test-token", "owner"), false);
});
