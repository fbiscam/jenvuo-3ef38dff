import { botMarket, botNewsWindow, botSettingsSchema, botTargetPct, effectiveBotControls } from "./bot-controls";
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
  let news = { news_block_from: 0, news_block_until: 0 }, newsKnown = !settings.news_shield;
  if (settings.news_shield && botMarket(symbol)) {
    try {
      const { loadCalendar } = await import("./news-calendar.server");
      const events = await loadCalendar(true);
      news = botNewsWindow(events, botMarket(symbol), Date.now());
      newsKnown = true;
    } catch { /* Unknown calendar pauses new entries; open-position protection continues. */ }
  }
  return { controls_version: 1, ...control, daily_target_pct: botTargetPct(plan, settings), ...news, news_known: newsKnown };
}