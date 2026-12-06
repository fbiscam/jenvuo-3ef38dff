import { z } from "zod";
import type { BotPlanId } from "./mt5-licenses";
import { percentageDailyTarget } from "./mt5-licenses";
import { pairsFor, type NewsPair } from "./pair-news";

export const botSettingsSchema = z.object({
  admin_halt: z.boolean(), close_positions: z.boolean(), btc_weekends: z.boolean(), news_shield: z.boolean(),
  pro_target_pct: z.number().min(0.1).max(2), elite_target_pct: z.number().min(0.1).max(2), ultra_target_pct: z.number().min(0.1).max(2),
  eur_risk_pct: z.number().min(0.1).max(1.5), loss_guard_pct: z.number().min(0.1).max(4.5),
  gold_max_sl: z.number().min(2.5).max(6.5), btc_max_sl: z.number().min(150).max(350), eur_max_sl_pips: z.number().min(8).max(18),
}).strict();
export type BotSettings = z.infer<typeof botSettingsSchema>;
export const BOT_DEFAULTS: BotSettings = {
  admin_halt: false, close_positions: false, btc_weekends: true, news_shield: true,
  pro_target_pct: 1, elite_target_pct: 1.5, ultra_target_pct: 2,
  eur_risk_pct: 1.5, loss_guard_pct: 4.5, gold_max_sl: 6.5, btc_max_sl: 350, eur_max_sl_pips: 18,
};
export const botAccessSchema = z.object({ token: z.string().max(4096).optional() });
export const botSaveSchema = botAccessSchema.extend({ settings: botSettingsSchema, expected_updated_at: z.string().datetime() });
export const botLicenseSchema = botAccessSchema.extend({ license_id: z.string().uuid(), admin_halt: z.boolean(), close_positions: z.boolean() });
export type LicenseControl = { admin_halt: boolean; close_positions: boolean };
export function effectiveBotControls(settings: BotSettings, individual?: LicenseControl | null) {
  return { ...settings, admin_halt: settings.admin_halt || settings.close_positions || !!individual?.admin_halt || !!individual?.close_positions,
    close_positions: settings.close_positions || !!individual?.close_positions };
}
export function botTargetPct(plan: BotPlanId, settings: BotSettings): number {
  return plan === "free" ? 0 : settings[`${plan === "premium" || plan === "vip" ? "ultra" : plan}_target_pct`];
}
export function botTargetUsd(plan: BotPlanId, balance: number, settings: BotSettings) {
  return percentageDailyTarget(botTargetPct(plan, settings), balance);
}
export function botMarket(symbol: string): NewsPair | null {
  const s = symbol.toUpperCase();
  if (s.includes("BTCUSD")) return "BTCUSD";
  if (s.includes("EURUSD")) return "EURUSD";
  if (s.includes("XAUUSD") || s.includes("GOLD")) return "XAUUSD";
  return null;
}
/** Same 45m-before/30m-after window as the existing EA; merge overlapping releases. */
export function botNewsWindow(events: { date: string; country: string; impact: string }[], pair: NewsPair | null, now: number) {
  const windows = events.filter(e => e.impact.toLowerCase() === "high" && pair && pairsFor(e.country, "High").includes(pair))
    .map(e => ({ from: Date.parse(e.date) - 45 * 60_000, until: Date.parse(e.date) + 30 * 60_000 }))
    .filter(w => Number.isFinite(w.from) && w.until >= now).sort((a, b) => a.from - b.from);
  const first = windows[0];
  if (!first) return { news_block_from: 0, news_block_until: 0 };
  let until = first.until;
  for (const w of windows.slice(1)) { if (w.from > until) break; until = Math.max(until, w.until); }
  return { news_block_from: Math.floor(first.from / 1000), news_block_until: Math.floor(until / 1000) };
}
/** A successful HTTP reply must never hide a failed database operation. */
export function requireBotDbResult<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw new Error("Bot database unavailable");
  return result.data;
}

/** Reject empty, malformed or previous-week news feeds, including at UTC rollover. */
export function botCalendarCurrent(events: { date: string }[], now: number): boolean {
  const day = new Date(now);
  day.setUTCHours(0, 0, 0, 0);
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 6) % 7);
  const start = day.getTime(), end = start + 7 * 86400000;
  return events.length > 0 && events.every(e => Number.isFinite(Date.parse(e.date))) &&
    events.some(e => Date.parse(e.date) >= start && Date.parse(e.date) < end);
}
