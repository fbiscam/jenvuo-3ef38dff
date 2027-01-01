import { copierSettingsSchema, type CopierSettings } from "./copier-settings";
import { botSettingsSchema, type BotSettings } from "./bot-controls";

export async function botAdminDb(token?: string) {
  const { isOpsUnlockedOrToken } = await import("./admin-guard.server");
  if (!await isOpsUnlockedOrToken(token)) throw new Error("Ops Console is locked.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}
export async function readBotAdmin(token?: string): Promise<{ settings: BotSettings; copier: CopierSettings; copier_updated_at: string; updated_at: string; licenses: { id: string; mt5_account: string | null; plan_id: string; admin_halt: boolean; close_positions: boolean }[] }> {
  const db = await botAdminDb(token);
  const { data: row, error } = await db.from("bot_remote_settings").select("*").eq("id", 1).single();
  if (error || !row) throw new Error("Cannot load bot settings.");
  const { id: _id, updated_at, ...fields } = row;
  const settings = botSettingsSchema.parse(Object.fromEntries(Object.entries(fields).map(([k,v]) => [k, k.endsWith("_pct") || k.includes("max_sl") ? Number(v) : v])));
  const { data: licenses, error: e } = await db.from("mt5_licenses").select("id,mt5_account,plan_id,bot_license_controls(admin_halt,close_positions)").is("revoked_at", null).order("created_at", { ascending: false }).limit(200);
  if (e) throw new Error("Cannot load licenses.");
  const remote=await db.from("copier_remote_settings").select("settings,updated_at").eq("id",1).single();
  if(remote.error||!remote.data)throw new Error("Cannot load receiver settings.");
  return { settings, copier:copierSettingsSchema.parse(remote.data.settings),copier_updated_at:remote.data.updated_at, updated_at, licenses: (licenses ?? []).map((l: any) => {
    const c = Array.isArray(l.bot_license_controls) ? l.bot_license_controls[0] : l.bot_license_controls;
    return { id: l.id, mt5_account: l.mt5_account, plan_id: l.plan_id, admin_halt: !!c?.admin_halt, close_positions: !!c?.close_positions };
  }) };
}
export async function writeBotAdmin(data: { token?: string; settings: BotSettings; expected_updated_at: string }) {
  const db = await botAdminDb(data.token);
  const { data: row, error } = await db.from("bot_remote_settings").update({ ...data.settings, updated_at: new Date().toISOString() })
    .eq("id", 1).eq("updated_at", data.expected_updated_at).select("id").maybeSingle();
  if (error) throw new Error("Cannot save bot settings.");
  if (!row) throw new Error("Settings changed in another tab. Refresh before saving.");
  return { ok: true };
}
export async function writeBotLicense(data: { token?: string; license_id: string; admin_halt: boolean; close_positions: boolean }) {
  const db = await botAdminDb(data.token);
  const { data: license, error: lookupError } = await db.from("mt5_licenses").select("id").eq("id", data.license_id).is("revoked_at", null).maybeSingle();
  if (lookupError || !license) throw new Error("Active license not found.");
  const { error } = await db.from("bot_license_controls").upsert({ license_id: data.license_id, admin_halt: data.admin_halt, close_positions: data.close_positions, updated_at: new Date().toISOString() });
  if (error) throw new Error("Cannot save license control.");
  return { ok: true };
}
export async function writeCopierAdmin(data:{token?:string;settings:CopierSettings;expected_updated_at:string}) {
 const db=await botAdminDb(data.token);
 const result=await db.from('copier_remote_settings').update({settings:copierSettingsSchema.parse(data.settings),updated_at:new Date().toISOString()}).eq('id',1).eq('updated_at',data.expected_updated_at).select('id').maybeSingle();
 if(result.error)throw new Error('Cannot save receiver settings.');
 if(!result.data)throw new Error('Settings changed. Refresh before saving.');
 return {ok:true};
}
