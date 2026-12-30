/// <reference types="bun" />
import { describe, expect, it, mock } from "bun:test";

const IP = "203.0.113.25";
let binding = IP;
let lookupFailed = false;
let planFailed = false;
let overCap = false;
const updates: Record<string, unknown>[] = [];
const reports: Record<string, unknown>[] = [];
const sessions: Record<string, unknown>[] = [];
const db = {
  from(table: string) {
    const query: any = {
      select(fields: string) { query.capLookup = fields === "id"; return query; },
      is() { return query; },
      or() { return query; },
      eq() { return query; },
      update(values: Record<string, unknown>) { updates.push(values); return query; },
      lt() { return query; },
      order() { return query; },
      limit() { return query; },
      insert(values: Record<string, unknown>) { sessions.push(values); return query; },
      upsert(values: Record<string, unknown>) { reports.push(values); return query; },
      then(resolve: (value: unknown) => unknown) { return Promise.resolve({ error: lookupFailed && table === "mt5_licenses" ? { message: "temporary failure" } : null, data: table === "mt5_licenses" ? [{ id: overCap && query.capLookup ? "older-ip" : "license", user_id: "user", mt5_account: binding, revoked_at: null, last_validated_at: null }] : null }).then(resolve); },
      maybeSingle: async () => ({ error: planFailed && table === "user_subscriptions" ? { message: "temporary failure" } : null, data: table === "user_subscriptions" ? { plan_id: "ultra", status: "active", is_trial: false, current_period_end: "2099-01-01T00:00:00Z" } : null }),
    };
    return query;
  },
  rpc: async () => ({ data: { state: "none" }, error: null }),
};
mock.module("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
const { checkBotByIp } = await import("../src/lib/mt5-ip-license.server");
const headers = new Headers({ "cf-connecting-ip": IP });
const { Route: validateRoute } = await import("../src/routes/api/public/licenses/validate");
const { Route: reportRoute } = await import("../src/routes/api/public/licenses/report");
type Handler = (context: { request: Request }) => Promise<Response>;
type ApiOptions = { server: { handlers: { POST: Handler } } };
const validate = (validateRoute.options as unknown as ApiOptions).server.handlers.POST;
const report = (reportRoute.options as unknown as ApiOptions).server.handlers.POST;
const request = (path: string, body: Record<string, unknown>) => new Request(`https://jenvu.com/api/public/licenses/${path}`, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": IP }, body: JSON.stringify(body) });

describe("MT5 account payload compatibility", () => {
  it("a legacy IP outside the oldest two cannot validate or bind", async () => {
    overCap = true;
    const before = updates.length;
    try {
      const result = await checkBotByIp({ ip: IP, account: "12345678" }, headers);
      expect(result.r).toEqual({ valid: false, reason: "no_plan" });
      expect(updates.length).toBe(before);
    } finally { overCap = false; }
  });
  it("database failure is retryable server_error, never IP not registered", async () => {
    lookupFailed = true;
    try {
      const response = await validate({ request: request("validate", { ip: IP, account: 12345678, ea_version: "8.10" }) });
      expect(await response.json()).toEqual({ valid: false, reason: "server_error" });
    } finally { lookupFailed = false; }
  });
  it("plan lookup failure cannot silently select the Free tier", async () => {
    planFailed = true;
    try {
      const response = await validate({ request: request("validate", { ip: IP, account: 12345678, ea_version: "8.10" }) });
      expect(await response.json()).toEqual({ valid: false, reason: "server_error" });
    } finally { planFailed = false; }
  });
  it("v8.10 receives its local engine target without remote settings", async () => {
    binding = IP;
    const response = await validate({ request: request("validate", { ip: IP, account: 12345678, ea_version: "8.10" }) });
    const body = await response.json();
    expect(body.valid).toBe(true);
    expect(body.daily_target_pct).toBe(2);
    expect(body.control_version).toBeUndefined();
  });
  it("legacy numeric account returns Ultra and binds the MT5 number", async () => {
    binding = IP;
    updates.length = 0;
    const result = await checkBotByIp({ ip: IP, account: 12345678 }, headers);
    expect(result.account).toBe("12345678");
    expect(result.r.valid && result.r.plan).toBe("ultra");
    expect(updates[0]?.['mt5_account']).toBe(`${IP}#12345678`);
  });
  it("current mt5_account payload is accepted", async () => {
    binding = IP;
    const result = await checkBotByIp({ ip: IP, mt5_account: "12345678" }, headers);
    expect(result.r.valid).toBe(true);
  });
  it("canonical field wins over the legacy alias", async () => {
    binding = `${IP}#12345678`;
    const result = await checkBotByIp({ ip: IP, mt5_account: "12345678", account: "87654321" }, headers);
    expect(result.r.valid).toBe(true);
    expect(result.account).toBe("12345678");
  });
  it("alias never bypasses caller IP verification or writes on refusal", async () => {
    binding = IP;
    updates.length = 0;
    const result = await checkBotByIp({ ip: IP, account: 12345678 }, new Headers({ "cf-connecting-ip": "198.51.100.7" }));
    expect(result.r).toEqual({ valid: false, reason: "ip_mismatch" });
    expect(updates).toHaveLength(0);
  });
  it("alias cannot replace an already-bound account", async () => {
    binding = `${IP}#12345678`;
    const result = await checkBotByIp({ ip: IP, account: "87654321" }, headers);
    expect(result.r).toEqual({ valid: false, reason: "account_mismatch" });
  });
  it("malformed account is refused before any binding", async () => {
    const result = await checkBotByIp({ ip: IP, account: "not-a-number" }, headers);
    expect(result.r).toEqual({ valid: false, reason: "malformed" });
  });
  it("legacy validate request returns Ultra through the actual HTTP handler", async () => {
    binding = IP;
    const response = await validate({ request: request("validate", { ip: IP, account: 12345678 }) });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.valid).toBe(true);
    expect(body.plan).toBe("ultra");
    expect(body.bind).toBeUndefined();
  });
  it("report saves balance, equity, account, owned trades and ON session", async () => {
    binding = `${IP}#12345678`;
    reports.length = 0;
    sessions.length = 0;
    const response = await report({ request: request("report", { ip: IP, account: 12345678, symbol: "EURUSD", balance: 2500, equity: 2505, today_profit: 5, trades_today: 3, open_trades: 3, open_lots: 0.36, event: "start" }) });
    expect((await response.json()).valid).toBe(true);
    expect(reports[0]?.['mt5_account']).toBe("12345678");
    expect(reports[0]?.['balance']).toBe(2500);
    expect(reports[0]?.['equity']).toBe(2505);
    expect(reports[0]?.['open_trades']).toBe(3);
    expect(reports[0]?.['open_lots']).toBe(0.36);
    expect(sessions[0]?.['ended_at']).toBeUndefined();
    expect(sessions[0]?.['mt5_account']).toBe("12345678");
  });
  it("stop report records OFF without overwriting balance telemetry", async () => {
    binding = `${IP}#12345678`;
    reports.length = 0;
    sessions.length = 0;
    const response = await report({ request: request("report", { ip: IP, mt5_account: "12345678", event: "stop", reason: "remove" }) });
    expect(await response.json()).toEqual({ valid: true, recorded: true });
    expect(sessions[0]?.['end_reason']).toBe("remove");
    expect(sessions[0]?.['ended_at']).toBeString();
    expect(reports).toHaveLength(0);
  });
});