import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

/** Run only with an explicitly provisioned disposable-account fixture; never pick a real member. */
const fixture = process.env['JENVU_SESSION_TEST_FIXTURE'];
describe("per-account Desktop/Mobile limits and revoked-token denial", { skip: !fixture }, () => {
  let qa: { email: string; password: string; ua: string; session: { access_token: string } };
  const base = process.env['SUPABASE_URL']!;
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  const app = "http://localhost:8080";
  const created: string[] = [];
  const signIn = async (ua: string) => {
    const res = await fetch(`${base}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: key, "content-type": "application/json", "user-agent": ua }, body: JSON.stringify({ email: qa.email, password: qa.password }) });
    assert.equal(res.status, 200, "disposable sign-in succeeds");
    const session = await res.json() as { access_token: string };
    created.push(session.access_token);
    return { token: session.access_token, ua };
  };
  const check = async (s: { token: string; ua: string }) => {
    const res = await fetch(`${app}/api/account-session`, { headers: { Authorization: `Bearer ${s.token}`, "user-agent": s.ua } });
    assert.equal(res.status, 200, "authenticated status endpoint answers");
    return (await res.json() as { allowed: boolean }).allowed;
  };
  let original: { token: string; ua: string };
  let second: { token: string; ua: string };
  let phone: { token: string; ua: string };
  let third: { token: string; ua: string };
  let newPhone: { token: string; ua: string };
  const mobileUa = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1";
  before(async () => {
    qa = JSON.parse(await readFile(fixture!, "utf8"));
    original = { token: qa.session.access_token, ua: qa.ua };
    await fetch(`${base}/auth/v1/logout?scope=others`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${original.token}` } });
    assert.equal(await check(original), true);
  });
  test("two Desktop sessions coexist", async () => {
    second = await signIn(qa.ua);
      assert.equal(await check(second), true);
      assert.equal(await check(original), true);
      console.log("PASS two Desktop sessions coexist");
  });
  test("one Mobile coexists with both Desktop sessions", async () => {
    phone = await signIn(mobileUa);
      assert.equal(await check(phone), true);
      assert.equal(await check(original), true);
      assert.equal(await check(second), true);
      console.log("PASS one Mobile coexists with both Desktop sessions");
  });
  test("third Desktop replaces oldest Desktop only", async () => {
    third = await signIn(qa.ua);
      assert.equal(await check(third), true);
      assert.equal(await check(original), false);
      assert.equal(await check(original), false);
      assert.equal(await check(second), true);
      assert.equal(await check(phone), true);
      console.log("PASS third Desktop replaces oldest Desktop only and cannot revive it");
  });
  test("second Mobile replaces old Mobile only", async () => {
    newPhone = await signIn(mobileUa);
      assert.equal(await check(newPhone), true);
      assert.equal(await check(phone), false);
      assert.equal(await check(second), true);
      assert.equal(await check(third), true);
      console.log("PASS second Mobile replaces old Mobile only");
  });
  test("replaced tokens cannot read stored data directly", async () => {
      const res = await fetch(`${base}/rest/v1/profiles?select=id`, { headers: { apikey: key, Authorization: `Bearer ${original.token}` } });
      assert.equal(res.status, 403);
      const body = await res.json() as { code: string };
      assert.equal(body.code, "42501");
      console.log("PASS replaced tokens cannot read stored private data directly");
  });
  test("tablet counts as Desktop and leaves Mobile alone", async () => {
    const tablet = await signIn("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1");
      assert.equal(await check(tablet), true);
      assert.equal(await check(second), false);
      assert.equal(await check(third), true);
      assert.equal(await check(newPhone), true);
      console.log("PASS tablet counts as Desktop and leaves Mobile alone");
  });
  after(async () => {
    for (const token of created) await fetch(`${base}/auth/v1/logout?scope=local`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${token}` } });
  });
});
