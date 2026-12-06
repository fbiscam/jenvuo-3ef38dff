import { botCalendarCurrent, botMarket, botNewsWindow, botSettingsSchema, botTargetPct, effectiveBotControls } from "./bot-controls";
import { fundedBalanceBlock } from "./funded-tiers";
import type { BotPlanId } from "./mt5-licenses";

/** Only called after the existing registered-IP/account check succeeds. Never cache halt state. */
export async function botControlsFor(db: any, licenseId: string, plan: BotPlanId, symbol: string) {
  const { data: raw, error } = await db.from("bot_remote_settings").select("*").eq("id", 1).single();
  if (error || !raw) throw new Error("Bot settings unavailable");
  const { id: _id, updated_at: _at, ...fields } = raw;
  const settings = botSettingsSchema.parse(Object.fromEntries(Object.entries(fields).map(([k,v]) => [k, k.endsWith("_pct") || k.includes("max_sl") ? Number(v) : v])));
  const { data: individual, error: licenseError } = await db.from("bot_license_controls").select("admin_halt,close_positions").eq("license_id", licenseId).maybeSingle();
  if (licenseError) throw new Error("Bot controls unavailable");
  const control = effectiveBotControls(settings, individual);
  const market = botMarket(symbol);
  if (!market) throw new Error("Unsupported bot market");
  let news = { news_block_from: 0, news_block_until: 0 }, newsKnown = !settings.news_shield;
  if (settings.news_shield && botMarket(symbol)) {
    try {
      const { loadCalendar } = await import("./news-calendar.server");
      const events = await loadCalendar(true);
      if (!botCalendarCurrent(events, Date.now())) throw new Error("Stale news calendar");
      news = botNewsWindow(events, market, Date.now());
      newsKnown = true;
    } catch { /* Unknown calendar pauses new entries; open-position protection continues. */ }
  }
  // v8.08 validation does not include balance: wait for its first authenticated report.
  let capacityBlock: string | null = null;
  if (plan !== "free") {
    const { data: report, error: reportError } = await db.from("mt5_bot_reports").select("balance,updated_at").eq("license_id", licenseId).order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (reportError) throw new Error("Bot balance unavailable");
    const fresh = report && Date.now() - Date.parse(report.updated_at) < 120_000;
    capacityBlock = fundedBalanceBlock(plan, fresh ? Number(report.balance) : NaN);
  }
  return { controls_version: 1, capacity_block: capacityBlock, ...control, admin_halt: control.admin_halt || !!capacityBlock, daily_target_pct: botTargetPct(plan, settings), ...news, news_known: newsKnown };
}
/** Account screens display the same remotely configured percentage as the EA. */
export async function readBotTargetPct(db: any, plan: BotPlanId): Promise<number | null> {
  if (plan === "free") return 0;
  const { data: raw, error } = await db.from("bot_remote_settings").select("*").eq("id", 1).single();
  if (error || !raw) return null;
  const { id: _id, updated_at: _at, ...fields } = raw;
  const parsed = botSettingsSchema.safeParse(Object.fromEntries(Object.entries(fields).map(([k,v]) => [k, k.endsWith("_pct") || k.includes("max_sl") ? Number(v) : v])));
  return parsed.success ? botTargetPct(plan, parsed.data) : null;
}
