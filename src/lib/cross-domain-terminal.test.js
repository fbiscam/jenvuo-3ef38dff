import { test, expect, mock, afterAll } from "bun:test";
const oldWindow = globalThis.window;
const oldDocument = globalThis.document;
let destination = "";
mock.module("@/integrations/supabase/client", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: null } }) } } }));
const { authSignInUrl, goAfterSignIn } = await import("./cross-domain-session");
globalThis.window = { location: { hostname: "terminal.jenvu.com", host: "terminal.jenvu.com", replace: (url) => { destination = url; } } };
globalThis.document = { cookie: "" };
afterAll(() => { globalThis.window = oldWindow; globalThis.document = oldDocument; mock.restore(); });
test("Terminal absolute return address becomes its protected internal path", () => {
  expect(authSignInUrl("https://terminal.jenvu.com/")).toBe("https://auth.jenvu.com/sign-in?redirect=%2Fdashboard%2Fterminal");
  expect(authSignInUrl("https://terminal.jenvu.com/?pair=BTC#chart")).toBe("https://auth.jenvu.com/sign-in?redirect=%2Fdashboard%2Fterminal%3Fpair%3DBTC%23chart");
});
test("completed sign-in returns directly to Terminal, not dashboard host", async () => {
  window.location.hostname = "auth.jenvu.com"; window.location.host = "auth.jenvu.com";
  expect(await goAfterSignIn("/dashboard/terminal", () => { throw Error("unexpected local fallback"); })).toBe(true);
  expect(destination).toBe("https://terminal.jenvu.com/");
  await goAfterSignIn("/dashboard/terminal?pair=BTC#chart", () => { throw Error("unexpected local fallback"); });
  expect(destination).toBe("https://terminal.jenvu.com/?pair=BTC#chart");
});
test("other completed sign-ins retain dashboard and public hosts", async () => {
  await goAfterSignIn("/dashboard/news", () => { throw Error("unexpected local fallback"); });
  expect(destination).toBe("https://dash.jenvu.com/news");
  await goAfterSignIn("/pricing", () => { throw Error("unexpected local fallback"); });
  expect(destination).toBe("https://jenvu.com/pricing");
});
