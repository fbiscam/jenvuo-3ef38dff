import { botDistributionAllowed } from "./bot-retirement";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { botAccessFor, botPlanFor, isPaidBotSub, licenseLimit, newLicenseKey, normalizeIp, parseBinding, targetsFor } from "./mt5-licenses";

export type Mt5LicenseRow = { id: string; license_key: string; mt5_account: string | null; plan_id: string; revoked_at: string | null; last_validated_at: string | null; created_at: string };

async function readPlan(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const { data: sub, error: planError } = await db.from("user_subscriptions").select("plan_id,status,is_trial,current_period_end,bot_included").eq("user_id", userId).maybeSingle();
  if (planError) throw new Error("Could not check your plan.");
  const { foundingBotFor } = await import("./mt5-ip-license.server");
  const founding = await foundingBotFor(db, userId);
  // All Bot surfaces share the active Ultra entitlement.
  const paid = isPaidBotSub(sub ?? null);
  const viaFounding = !paid && founding.state === "active";
  const access = botAccessFor(sub ?? null, founding.state === "active");
  const plan = botPlanFor(sub ?? null, founding.state === "active");
  const t = targetsFor(plan, userId);
  const allowed = !!access;
  const { readBotTargetPct } = await import("./bot-controls.server");
  const dailyTargetPct = await readBotTargetPct(db, plan);
  return { db, plan, allowed, dailyTargetPct, viaFounding, founding, limit: allowed ? licenseLimit(plan) : 0, expiresAt: paid ? (sub.current_period_end as string | null) : null, dailyTarget: allowed ? t.daily : 0, monthlyTarget: allowed ? t.monthly : 0 };
}

export const getMt5Access = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { secondStepBlock } = await import('./two-factor.server');
    const blocked=await secondStepBlock({userId:context.userId,claims:context.claims as Record<string,unknown>});
    if(blocked)throw new Error(blocked);
    const { db, ...access } = await readPlan(context.userId);
    const { data, error } = await db.from("mt5_licenses").select("id,license_key,mt5_account,plan_id,revoked_at,last_validated_at,created_at").eq("user_id", context.userId).order("created_at", { ascending: false });
    if (error) throw new Error("Could not load registered IPs.");
    return { ...access, licenses: (access.allowed ? data ?? [] : []) as Mt5LicenseRow[] };
  });

/** Billing: whether the caller is an approved Founding member (decides the plan feature list). */
export const getFoundingMembership = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { isFoundingMember, isVerifiedFoundingMember } = await import("./founding-bot");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { foundingBotFor } = await import("./mt5-ip-license.server");
    const info = await foundingBotFor(supabaseAdmin as any, context.userId);
    const { data: isAdmin } = await (context.supabase as any).rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { activeTrialPlan } = await import("./id-gate.server");
    const trialPlan = isFoundingMember(info.state) && !isAdmin ? await activeTrialPlan(context.userId) : null;
    return { member: isFoundingMember(info.state), verified: isVerifiedFoundingMember(info), isAdmin: !!isAdmin, trialPlan };
  });

/**
 * Sidebar: the JX Bot page always opens, so Free accounts can see it and buy a plan;
 * downloads and IPs stay locked server-side by `readPlan`.
 */
export const getJxBotNavAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({ open: true }));

export const createMt5License = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ ip: z.string().trim().refine((v) => !!normalizeIp(v), "Enter a valid IP address") }).parse(d))
  .handler(async ({ context, data }) => {
    if (!botDistributionAllowed()) throw new Error("Bot distribution has been discontinued.");
    const { db, allowed, limit, plan } = await readPlan(context.userId);
    if (!allowed) return { ok: false as const, error: "JX Bot is not available on this account." };
    const { data: rows, error: rowsError } = await db.from("mt5_licenses").select("id,mt5_account").eq("user_id", context.userId).is("revoked_at", null);
    if (rowsError) throw new Error("Could not check your registered IPs.");
    const list = rows ?? [];
    const ip = normalizeIp(data.ip);
    // 1 IP = 1 license across every user.
    const { findLicenseByIp } = await import("./mt5-ip-license.server");
    if (await findLicenseByIp(db, ip)) return { ok: false as const, error: "This IP address already has a license." };
    // Fill an unbound license (no IP yet, incl. old MT5-account licenses) first.
    const free = list.find((r: any) => !parseBinding(r.mt5_account).ip);
    if (free) {
      const { error } = await db.from("mt5_licenses").update({ mt5_account: ip, plan_id: plan }).eq("id", free.id);
      return error ? { ok: false as const, error: "Could not register this IP. Maximum two IPs; each IP belongs to one account." } : { ok: true as const };
    }
    if (list.filter((r:any)=>!!parseBinding(r.mt5_account).ip).length >= limit) return { ok: false as const, error: `Your plan allows ${limit} license${limit > 1 ? "s" : ""}. Delete one or upgrade.` };
    const { error } = await db.from("mt5_licenses").insert({ user_id: context.userId, license_key: newLicenseKey(), mt5_account: ip, plan_id: plan });
    return error ? { ok: false as const, error: "Could not create the license." } : { ok: true as const };
  });

export const revokeMt5License = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    // Permanent delete: the row is removed, so the key stops validating at the next check.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await (supabaseAdmin as any).from("mt5_licenses").delete().eq("id", data.id).eq("user_id", context.userId);
    if (error) throw new Error("Could not delete the license.");
    return { ok: true as const };
  });

export const getBotDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!botDistributionAllowed()) throw new Error("Bot distribution has been discontinued.");
    const { db, allowed } = await readPlan(context.userId);
    if (!allowed) return { ok: false as const, error: "JX Bot is not available on this account." };
    const { TERMINAL_COPIER_RELEASE: CUSTOMER_BOT_RELEASE } = await import("@/lib/bot-release");
    if (!CUSTOMER_BOT_RELEASE.verified) return { ok: false as const, error: "The Gold M30 receiver is awaiting MT5 compilation and demo verification. Customer download is not released yet." };
    const { data, error } = await db.storage.from("bot-files").createSignedUrl(CUSTOMER_BOT_RELEASE.storagePath, 300, { download: CUSTOMER_BOT_RELEASE.filename });
    return error || !data ? { ok: false as const, error: "Download unavailable." } : { ok: true as const, url: data.signedUrl as string, filename: CUSTOMER_BOT_RELEASE.filename };
  });

export type BotReportRow = { license_id: string; day: string; mt5_account: string; symbol: string; balance: number; equity: number; today_profit: number; trades_today: number; open_trades: number; open_lots: number; target_hit: boolean; updated_at: string; daily_target?: number | null };

export type BotSessionRow = { id: string; mt5_account: string; started_at: string; last_seen_at: string; ended_at: string | null; end_reason: string | null };

/** Bot Usage page: last 30 days of reports for the signed-in user's bots (RLS: own rows only). */
export const getBotUsage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { db: _db, ...access } = await readPlan(context.userId);
    const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const { data } = await (context.supabase as any)
      .from("mt5_bot_reports")
      .select("license_id,day,mt5_account,symbol,balance,equity,start_balance,today_profit,trades_today,open_trades,open_lots,target_hit,updated_at")
      .gte("day", since)
      .order("day", { ascending: true });
    const { percentageDailyTarget } = await import("./mt5-licenses");
    const rows = ((data ?? []) as any[]).map((r) => ({ ...r, balance: Number(r.balance), equity: Number(r.equity), today_profit: Number(r.today_profit), open_lots: Number(r.open_lots), daily_target: access.dailyTargetPct === null ? null : percentageDailyTarget(access.dailyTargetPct, Number(r.start_balance) || Math.max(0, Number(r.equity) - Number(r.today_profit))) })) as BotReportRow[];
    const since3 = new Date(Date.now() - 3 * 86400000).toISOString();
    const { data: ses } = await (context.supabase as any)
      .from("mt5_bot_sessions")
      .select("id,mt5_account,started_at,last_seen_at,ended_at,end_reason")
      .or(`started_at.gte.${since3},last_seen_at.gte.${since3}`)
      .order("started_at", { ascending: false })
      .limit(200);
    const { botAccountDeleteBlock } = await import("./mt5-licenses");
    const { data: lic } = await _db.from("mt5_licenses").select("id,mt5_account,revoked_at").eq("user_id", context.userId);
    const sessions = (ses ?? []) as BotSessionRow[];
    const deleteBlock: Record<string, "live_license" | "running" | null> = {};
    for (const acc of new Set([...rows.map((r) => r.mt5_account), ...sessions.map((s) => s.mt5_account)])) deleteBlock[acc] = botAccountDeleteBlock(acc, lic ?? [], rows, sessions);
    return { plan: access.plan, allowed: access.allowed, limit: access.limit, dailyTarget: access.dailyTarget, dailyTargetPct: access.dailyTargetPct, rows, sessions, deleteBlock };
  });

/** Bot Usage: remove an MT5 account's history. Refused while it is live on a JX Bot license or running. */
export const deleteBotAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ account: z.string().trim().regex(/^\d{3,20}$/) }).parse(d))
  .handler(async ({ context, data }) => {
    const { botAccountDeleteBlock } = await import("./mt5-licenses");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    const uid = context.userId;
    const [{ data: lic }, { data: rep }, { data: ses }] = await Promise.all([
      db.from("mt5_licenses").select("id,mt5_account,revoked_at").eq("user_id", uid),
      db.from("mt5_bot_reports").select("license_id,mt5_account,updated_at").eq("user_id", uid).eq("mt5_account", data.account),
      db.from("mt5_bot_sessions").select("mt5_account,last_seen_at,ended_at").eq("user_id", uid).eq("mt5_account", data.account),
    ]);
    if (!(rep ?? []).length && !(ses ?? []).length) return { ok: false as const, error: "Account not found." };
    const block = botAccountDeleteBlock(data.account, lic ?? [], rep ?? [], ses ?? []);
    if (block === "live_license") return { ok: false as const, error: "This account is live on your JX Bot plan. Delete its IP on the JX Bot page first." };
    if (block === "running") return { ok: false as const, error: "This account's bot is running. Remove the bot from the chart first." };
    const r1 = await db.from("mt5_bot_reports").delete().eq("user_id", uid).eq("mt5_account", data.account);
    const r2 = await db.from("mt5_bot_sessions").delete().eq("user_id", uid).eq("mt5_account", data.account);
    if (r1.error || r2.error) return { ok: false as const, error: "Could not delete the account." };
    return { ok: true as const };
  });
