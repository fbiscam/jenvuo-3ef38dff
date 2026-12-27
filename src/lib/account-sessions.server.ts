import { createClient } from "@supabase/supabase-js";
import { getRequestHeader } from "@tanstack/react-start/server";

/** Caller identity is verified here, never taken from a browser-supplied ID. */
export async function accountSessionAllowed(): Promise<boolean | null> {
  const header = getRequestHeader("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!url || !key) throw new Error("Session check unavailable");
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getClaims(token);
  // API keys and public hooks keep their own caller verification.
  if (error || !data?.claims?.sub) return null;
  const userId = String(data.claims.sub);
  const sessionId = data.claims['session_id'];
  if (typeof sessionId !== "string") return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: existing, error: lookupError } = await supabaseAdmin.from("account_device_sessions").select("revoked_at").eq("session_id", sessionId).eq("user_id", userId).maybeSingle();
  if (lookupError) throw new Error("Session check unavailable");
  if (existing?.revoked_at) return false;
  if (!existing) {
    const { secondStepBlock } = await import("./two-factor.server");
    if (await secondStepBlock({ userId, claims: data.claims })) return true;
  }
  const { data: allowed, error: registerError } = await supabaseAdmin.rpc("register_account_device_session", { _user_id: userId, _session_id: sessionId, _user_agent: getRequestHeader("user-agent") ?? "" });
  if (registerError) throw new Error("Session check unavailable");
  return allowed === true;
}
