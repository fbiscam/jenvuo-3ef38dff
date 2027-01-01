// Durable (database-backed) Ask Jenvu daily counters; the in-memory speed
// limit alone resets per server instance.
import { askQuotaDecision, type AskQuotaDecision } from "./ask-jenvu-quota";

async function bump(bucket: string): Promise<number | null> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("bump_ask_jenvu_anon", { _bucket: bucket });
    return error || typeof data !== "number" ? null : data;
  } catch {
    return null;
  }
}

async function hashed(value: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(bytes.slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function takeAskJenvuQuota(userId: string | null, ip: string): Promise<AskQuotaDecision> {
  if (userId) return askQuotaDecision(true, await bump(`user:${userId}`));
  const own = await bump(`ip:${await hashed(ip)}`);
  const first = askQuotaDecision(false, own, 0);
  if (!first.allowed) return first;
  return askQuotaDecision(false, own, await bump("visitors:all"));
}
