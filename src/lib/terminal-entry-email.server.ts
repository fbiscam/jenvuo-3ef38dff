import { computeSmcOverlay } from './chart/smc-overlay';
import { breakevenClaimAt, breakevenEmail, breakevenEmailEligible, combinedEntryEmail, entryEmailEligible, exitClaimAt, exitEmail, exitEmailEligible } from './terminal-entry-email';
import { terminalEmailAudience, TERMINAL_EMAILS_STARTED_AT } from './terminal-email-audience';

/** One shared 30M chart snapshot; active eligible accounts default on, explicit off is respected. */
export async function processTerminalEntryEmails() {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const { isMarketClosed } = await import('./signals/qualification');
  if (isMarketClosed(new Date())) return { sent: 0 };
  const { loadTerminalChart } = await import('./gold-analysis.functions');
  const payload = await loadTerminalChart('30m', 'XAUUSD');
  const now = Date.now();
  const open = payload.bars.filter(b => !isMarketClosed(new Date(b.time * 1000)));
  const current = open.at(-1);
  const forming = current && (current.time + payload.stepSeconds) * 1000 > now ? current : null;
  const overlay = computeSmcOverlay(open.filter(b => (b.time + payload.stepSeconds) * 1000 <= now), current?.close ?? 0, forming, { useVolume: false, strict30m: true, includeTradeHistory: true });
  const trades = overlay.confirmationTrades ?? (overlay.swingBreak ? [overlay.swingBreak] : []);
  if (!trades.length) return { sent: 0 };
  const { sendTemplateEmail } = await import('./email-templates/send-email');
  let sent = 0;
  let after = '00000000-0000-0000-0000-000000000000';
  for (;;) {
    const page = await db.from('user_subscriptions').select('user_id,plan_id,status,is_trial,trial_ends_at,current_period_end,current_period_start,created_at')
      .neq('plan_id', 'free').in('status', ['active', 'trialing']).gt('user_id', after).order('user_id').limit(100);
    if (page.error) throw new Error('Terminal email audience lookup failed');
    const subscriptions = page.data ?? [];
    for (const sub of subscriptions) {
      const pref = await db.from('terminal_entry_email_preferences').select('enabled,enabled_at').eq('user_id', sub.user_id).maybeSingle();
      if (pref.error) throw new Error('Terminal email preference lookup failed');
      if (!terminalEmailAudience(sub, pref.data, now)) continue;
      const since = new Date(Math.max(Date.parse(TERMINAL_EMAILS_STARTED_AT), Date.parse(pref.data?.enabled_at ?? sub.current_period_start ?? sub.created_at))).toISOString();
      const jobs = [
        ...trades.filter(t => entryEmailEligible(t, true, since, now)).map(trade => ({
          claimAt: new Date(trade.entryT).toISOString(), template: 'terminal-entry',
          eligible: (since: string, now: number) => entryEmailEligible(trade, true, since, now),
          data: () => combinedEntryEmail(trade), key: `terminal-xau-30m-${sub.user_id}-${trade.entryT}`,
        })),
        ...trades.filter(t => breakevenEmailEligible(t, true, since, now, forming ? forming.time * 1000 : undefined)).map(trade => ({
          claimAt: breakevenClaimAt(trade), template: 'terminal-breakeven',
          eligible: (since: string, now: number) => breakevenEmailEligible(trade, true, since, now, forming ? forming.time * 1000 : undefined),
          data: () => breakevenEmail(trade), key: `terminal-xau-30m-be-${sub.user_id}-${trade.entryT}`,
        })),
        ...trades.filter(t => exitEmailEligible(t, true, since, now)).map(trade => ({
          claimAt: exitClaimAt(trade), template: 'terminal-exit',
          eligible: (since: string, now: number) => exitEmailEligible(trade, true, since, now),
          data: () => exitEmail(trade), key: `terminal-xau-30m-exit-${sub.user_id}-${trade.exitT}`,
        })),
      ];
      if (!jobs.length) continue;
      const user = await db.auth.admin.getUserById(sub.user_id);
      const email = user.data.user?.email;
      if (user.error || !email || !user.data.user?.email_confirmed_at) continue;
      for (const job of jobs) {
        const claim = await db.rpc('claim_terminal_entry_email', { _user_id: sub.user_id, _entry_at: job.claimAt });
        if (claim.error) throw new Error('Terminal email claim failed');
        if (!claim.data) continue;
        const [prefNow, subNow] = await Promise.all([
          db.from('terminal_entry_email_preferences').select('enabled,enabled_at').eq('user_id',sub.user_id).maybeSingle(),
          db.from('user_subscriptions').select('plan_id,status,is_trial,trial_ends_at,current_period_end').eq('user_id',sub.user_id).maybeSingle(),
        ]);
        if (prefNow.error || subNow.error) throw new Error('Terminal email eligibility recheck failed');
        const sendNow = Date.now();
        if (!terminalEmailAudience(subNow.data, prefNow.data, sendNow) || !job.eligible(prefNow.data?.enabled_at ?? since, sendNow)) continue;
        let status: 'sent' | 'suppressed' | 'failed' = 'failed';
        try {
          const result = await sendTemplateEmail(job.template, email, { templateData: job.data(), idempotencyKey: job.key });
          status = result.sent ? 'sent' : result.reason === 'recipient_suppressed' ? 'suppressed' : 'failed';
          if (result.sent) sent++;
        } catch { console.error('Terminal email delivery failed'); }
        const saved = await db.from('terminal_entry_email_deliveries').update({ status, updated_at: new Date().toISOString() }).eq('user_id', sub.user_id).eq('entry_at', job.claimAt);
        if (saved.error) throw new Error('Terminal email delivery recording failed');
      }
    }
    if (subscriptions.length < 100) break;
    after = subscriptions.at(-1)!.user_id;
  }
  return { sent };
}
