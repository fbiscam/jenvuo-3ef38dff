import { describe, test, expect, mock } from "bun:test";
import { clientErrorInput, clientErrorRecord } from "../src/lib/client-error";
import { visibleCommunityMediaPost } from "../src/lib/community-media-access.server";

let user: any = null;
let applications: any[] = [];
let queriedEmail = false;
const db: any = {
  auth: { admin: { getUserById: async () => ({ data: { user } }) } },
  rpc: async () => ({ data: false }),
  from(table: string) {
    let rows = table === "founding_applications" ? [...applications] : [];
    const q: any = {
      select: () => q,
      eq: (key: string, value: unknown) => { rows = rows.filter(r => r[key] === value); return q; },
      is: (key: string, value: unknown) => { rows = rows.filter(r => r[key] === value); return q; },
      ilike: (key: string, value: string) => { queriedEmail = true; rows = rows.filter(r => r[key]?.toLowerCase() === value); return q; },
      in: (key: string, values: unknown[]) => { rows = rows.filter(r => values.includes(r[key])); return q; },
      order: () => q,
      limit: (n: number) => { rows = rows.slice(0, n); return q; },
      maybeSingle: async () => ({ data: rows[0] ?? null }),
      then: (resolve: any) => Promise.resolve({ data: rows }).then(resolve),
    };
    return q;
  },
};
mock.module("../src/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
mock.module("../src/lib/account-access.server", () => ({ readAccountAccess: async () => ({ planActive: true }) }));
const { checkPlanAccess } = await import("../src/lib/terminal-access.server");
const { idActionBlock } = await import("../src/lib/id-gate.server");

describe("confirmed ownership and identity gating", () => {
  const app = { id: "a", user_id: null, email: "member@example.com", status: "approved", document_status: "verified", founding_started_at: new Date().toISOString() };
  test("unconfirmed email and a supplied member email never unlock paid news", async () => {
    applications = [app]; queriedEmail = false;
    user = { id: "caller", email: app.email, app_metadata: { provider: "lovable" } };
    expect((await checkPlanAccess(db, "caller", app.email)).allowed).toBe(false);
    expect(queriedEmail).toBe(false);
  });
  test("confirmed mailbox can match only an unlinked application", async () => {
    user = { id: "caller", email: app.email, email_confirmed_at: "2026-01-01", app_metadata: { provider: "google" } };
    applications = [{ ...app, user_id: "someone-else" }];
    expect((await checkPlanAccess(db, "caller", app.email)).allowed).toBe(false);
    applications = [app];
    expect((await checkPlanAccess(db, "caller", "fake@example.com")).allowed).toBe(true);
  });
  test("a newer pending application cannot hide an approved unverified identity", async () => {
    applications = [{ ...app, user_id: "caller", status: "pending" }, { ...app, user_id: "caller", document_status: "received" }];
    expect(await idActionBlock("caller")).toContain("Verify your ID");
  });
});

describe("revoked reply media", () => {
  function mediaDb(results: any[]) {
    return { from: () => { const q: any = {}; for (const method of ["select", "eq", "is", "contains", "limit"]) q[method] = () => q; q.maybeSingle = async () => results.shift(); return q; } };
  }
  test("a visible reply under a removed parent cannot be downloaded", async () => {
    expect(await visibleCommunityMediaPost(mediaDb([{ data: { id: "reply", parent_post_id: "parent" } }, { data: null }]), "owner", "file")).toBe(false);
  });
  test("visible parent preserves media access", async () => {
    expect(await visibleCommunityMediaPost(mediaDb([{ data: { id: "reply", parent_post_id: "parent" } }, { data: { id: "parent" } }]), "owner", "file")).toBe(true);
  });
  test("visibility lookup errors fail closed", async () => {
    expect(await visibleCommunityMediaPost(mediaDb([{ data: { id: "reply", parent_post_id: "parent" } }, { error: {} }]), "owner", "file")).toBe(false);
  });
});

describe("untrusted client reports", () => {
  test("matching messages cannot target a trusted incident fingerprint", () => {
    const data = clientErrorInput.parse({ message: "Existing incident", source: "server", metadata: { trusted: true } });
    const one = clientErrorRecord(data, "one", null);
    const two = clientErrorRecord(data, "two", null);
    expect(one.fingerprint).not.toBe(two.fingerprint);
    expect(one.source).toBe("client");
    expect(one.metadata).toEqual({ untrusted_client_report: true });
  });
  test("invalid severity and oversized messages are rejected", () => {
    expect(clientErrorInput.safeParse({ message: "x", severity: "critical" }).success).toBe(false);
    expect(clientErrorInput.safeParse({ message: "x".repeat(4001) }).success).toBe(false);
  });
});