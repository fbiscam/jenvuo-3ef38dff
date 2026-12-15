import { replaySwingEntries } from "./chart/swing-entry-history";
import { combinedEntryEmail, entryEmailEligible, exitClaimAt, exitEmail, exitEmailEligible } from "./terminal-entry-email";

/** Scheduled server work only; no browser sends and no historic alert revival. */
export async function processTerminalEntryEmails() {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  // Read one subscriber first to avoid fetching candles when nobody opted in.
  const probe = await db.from("terminal_entry_email_preferences").select("user_id").eq("enabled", true).limit(1);
  if (probe.error) throw new Error("Entry email subscriber lookup failed");
  if (!probe.data?.length) return { sent: 0 };
  const { isMarketClosed } = await import("./signals/qualification");
  if (isMarketClosed(new Date())) return { sent: 0 };
  const { loadTerminalChart } = await import("./gold-analysis.functions");
  const payload = await loadTerminalChart("15m", "XAUUSD");
  const now = Date.now();
  const open = payload.bars.filter(b => !isMarketClosed(new Date(b.time * 1000)));
  const candle = (b: typeof open[number]) => ({ t: b.time * 1000, o: b.open, h: b.high, l: b.low, c: b.close });
  const bars = open.filter(b => (b.time + payload.stepSeconds) * 1000 <= now).map(candle);
  const current = open.at(-1);
  const forming = current && (current.time + payload.stepSeconds) * 1000 > now ? candle(current) : null;
  const trades = replaySwingEntries(bars, undefined, forming);
  const { sendTemplateEmail } = await import("./email-templates/send-email");
  let sent = 0;
  let after = "";
  // Cursor pages bound memory and process recipients sequentially.
  for (;;) {
    const page = await db.from("terminal_entry_email_preferences").select("user_id,enabled,enabled_at")
      .eq("enabled", true).gt("user_id", after || "00000000-0000-0000-0000-000000000000").order("user_id").limit(100);
    if (page.error) throw new Error("Entry email preferences lookup failed");
    const prefs = page.data ?? [];
    for (const pref of prefs) {
      const jobs = [
        ...trades.filter(t => entryEmailEligible(t, pref.enabled, pref.enabled_at, now)).map(trade => ({
          claimAt: new Date(trade.entryT).toISOString(), template: "terminal-entry",
          data: () => combinedEntryEmail(trade, trades[trades.indexOf(trade) - 1]) as Record<string, unknown>,
          key: `terminal-xau-15m-${pref.user_id}-${trade.entryT}`,
          still: (enabled: boolean, enabledAt: string | null) => entryEmailEligible(trade, enabled, enabledAt, now),
        })),
        // Fresh-swing exits: same opt-in, own template and claim time.
        ...trades.filter(t => exitEmailEligible(t, pref.enabled, pref.enabled_at, now)).map(trade => ({
          claimAt: exitClaimAt(trade), template: "terminal-exit",
          data: () => exitEmail(trade) as Record<string, unknown>,
          key: `terminal-xau-15m-exit-${pref.user_id}-${trade.exitT}`,
          still: (enabled: boolean, enabledAt: string | null) => exitEmailEligible(trade, enabled, enabledAt, now),
        })),
      ];
      if (!jobs.length) continue;
      const user = await db.auth.admin.getUserById(pref.user_id);
      const email = user.data.user?.email;
      if (user.error || !email || !user.data.user?.email_confirmed_at) continue;
      for (const job of jobs) {
        const claim = await db.rpc("claim_terminal_entry_email", { _user_id: pref.user_id, _entry_at: job.claimAt });
        if (claim.error) throw new Error("Entry email claim failed");
        if (!claim.data) continue;
        // Recheck opt-in immediately before send: an OFF choice cancels pending sends.
        const current = await db.from("terminal_entry_email_preferences").select("enabled,enabled_at").eq("user_id", pref.user_id).single();
        if (current.error) throw new Error("Entry email preference recheck failed");
        if (!job.still(current.data.enabled, current.data.enabled_at)) continue;
        let status: "sent" | "suppressed" | "failed" = "failed";
        try {
          const result = await sendTemplateEmail(job.template, email, { templateData: job.data(), idempotencyKey: job.key });
          status = result.sent ? "sent" : result.reason === "recipient_suppressed" ? "suppressed" : "failed";
          if (result.sent) sent++;
        } catch {
          console.error("Terminal entry email delivery failed");
        }
        const saved = await db.from("terminal_entry_email_deliveries").update({ status, updated_at: new Date().toISOString() })
          .eq("user_id", pref.user_id).eq("entry_at", job.claimAt);
        if (saved.error) throw new Error("Entry email delivery recording failed");
      }
    }
    if (prefs.length < 100) break;
    after = prefs.at(-1)!.user_id;
  }
  return { sent };
}