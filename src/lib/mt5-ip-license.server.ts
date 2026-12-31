import { evaluateIpLicense, formatBinding, licenseCheckDue, normalizeIp, requestIp, type ValidateResult } from "@/lib/mt5-licenses";
import type { FoundingBotState } from "@/lib/founding-bot";

export type FoundingBotInfo = { state: FoundingBotState; profit: number; review_at: string | null; verified_at: string | null; locked_at: string | null; milestone: boolean };

/** Founding JX Bot state from the database rule (also locks + notifies once the $200 / 30-day check is met). */
export async function foundingBotFor(db: any, userId: string): Promise<FoundingBotInfo> {
  const { data, error } = await db.rpc("founding_bot_check", { _user_id: userId });
  if (error || !data) return { state: "none", profit: 0, review_at: null, verified_at: null, locked_at: null, milestone: false };
  return { state: data.state, profit: Number(data.profit) || 0, review_at: data.review_at ?? null, verified_at: data.verified_at ?? null, locked_at: data.locked_at ?? null, milestone: !!data.milestone };
}

/** Find the active license registered for an IP (binding "ip" or "ip#account"). */
export async function findLicenseByIp(db: any, ip: string) {
  // One lookup for both binding shapes ("ip" and "ip#account"); `ip` is already normalized (digits, hex, dots, colons only).
  const { data, error } = await db
    .from("mt5_licenses")
    .select("id,user_id,mt5_account,revoked_at,last_validated_at")
    .is("revoked_at", null)
    .or(`mt5_account.eq."${ip}",mt5_account.like."${ip}#*"`)
    .limit(2);
  if (error) throw new Error("License lookup unavailable");
  const rows = (data ?? []) as { id: string; user_id: string; mt5_account: string | null; revoked_at: string | null; last_validated_at: string | null }[];
  return rows.find((r) => r.mt5_account === ip) ?? rows[0] ?? null;
}

/** Shared by validate + report: check the bot's IP/account and lock the first account in. */
export async function checkBotByIp(body: any, headers: Headers): Promise<{ r: ValidateResult; lic: any; account: string }> {
  const enteredIp = normalizeIp(String(body?.ip ?? "").slice(0, 45));
  // Current EAs send mt5_account; v7.20 sent account. Canonical wins if both exist.
  const account = String(body?.mt5_account ?? body?.account ?? "").trim().slice(0, 20);
  const pre = evaluateIpLicense(enteredIp, enteredIp, account, { mt5_account: enteredIp, revoked_at: null }, null);
  if (!pre.valid && pre.reason === "malformed") return { r: pre, lic: null, account };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const lic = await findLicenseByIp(db, enteredIp);
  let sub = null;
  let foundingBot = false;
  if (lic) {
    const { data, error } = await db.from("user_subscriptions").select("plan_id,status,is_trial,current_period_end,bot_included").eq("user_id", lic.user_id).maybeSingle();
    // Active non-trial Ultra only, including legacy validator callers.
    if (error) throw new Error("Plan lookup unavailable");
    sub = data ?? null;
    foundingBot = (await foundingBotFor(db, lic.user_id)).state === "active";
  }
  const r = evaluateIpLicense(enteredIp, requestIp(headers), account, lic, sub, Date.now(), foundingBot);
  if(r.valid){
    const slots=await db.from("mt5_licenses").select("id,mt5_account").eq("user_id",lic.user_id).is("revoked_at",null).or('mt5_account.like.*.*,mt5_account.like.*:*').order("created_at").order("id").limit(2);
    if(slots.error)throw new Error("License slots unavailable");
    if(!(slots.data??[]).some((slot:any)=>slot.id===lic.id))return {r:{valid:false,reason:"no_plan"},lic,account};
  }

  // Skip the per-minute rewrite: only bind a new account or refresh "last check" every few minutes.
  if (r.valid && (r.bind || licenseCheckDue(lic.last_validated_at))) {
    const update = await db.from("mt5_licenses").update({ last_validated_at: new Date().toISOString(), ...(r.bind ? { mt5_account: formatBinding(enteredIp, account) } : {}) })
      .eq("id", lic.id).eq("mt5_account",lic.mt5_account).is("revoked_at",null).select("id");
    if(update.error)throw new Error("License binding unavailable");
    if(!update.data?.length)return {r:{valid:false,reason:"account_mismatch"},lic,account};
  }
  return { r, lic, account };
}
