import { computeSmcOverlay } from './chart/smc-overlay';
import { breakevenClaimAt, breakevenEmail, breakevenEmailEligible, combinedEntryEmail, entryEmailEligible, exitClaimAt, exitEmail, exitEmailEligible, rrClaimAt, rrEmail, rrEmailEligible, terminalEntryAllowed } from './terminal-entry-email';
import { issuedSignalAllowed } from './chart/issued-signal';
import { terminalEmailAudience, TERMINAL_EMAILS_STARTED_AT } from './terminal-email-audience';

/** One shared 30M chart snapshot; active eligible accounts default on, explicit off is respected. */
export async function processTerminalEntryEmails() {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const { isMarketClosed } = await import('./signals/qualification');
  if (isMarketClosed(new Date())) {
    console.info('[terminal-emails]', { outcome: 'market-closed', sent: 0 });
    return { sent: 0 };
  }
  const { loadTerminalChart } = await import('./gold-analysis.functions');
  const { loadCalendar } = await import('./news-calendar.server');
  const [payload, events] = await Promise.all([
    loadTerminalChart('30m', 'XAUUSD'),
    loadCalendar(true).catch(() => {
      console.warn('[terminal-emails] Calendar unavailable: new entry emails blocked; exits and RR continue');
      return null;
    }),
  ]);
  const now = Date.now();
  const open = payload.bars.filter(b => !isMarketClosed(new Date(b.time * 1000)));
  const current = open.at(-1);
  const forming = current && (current.time + payload.stepSeconds) * 1000 > now ? current : null;
  const overlay = computeSmcOverlay(open.filter(b => (b.time + payload.stepSeconds) * 1000 <= now), current?.close ?? 0, forming, {
    useVolume: false, strict30m: true, includeTradeHistory: true, signalAsset: 'XAUUSD',
    intervalSeconds: payload.stepSeconds, decisionTime: now, stepTrailing: true,
  });
  const trades = (overlay.confirmationTrades ?? (overlay.swingBreak ? [overlay.swingBreak] : []))
    .filter(trade => issuedSignalAllowed({ trade, strategies: [] }, 'XAUUSD', payload.stepSeconds));
  console.info('[terminal-emails] Snapshot', { provider: payload.provider, bars: open.length,
    latestBarAt: current ? new Date(current.time * 1000).toISOString() : null,
    trades: trades.length, latestEntryAt: trades.at(-1) ? new Date(trades.at(-1)!.entryT + 1800000).toISOString() : null });
  // MT5 copier reads this shared snapshot; a failed save only makes it stale (no new bot entries).
  const { BOT_SIGNAL_KEY, botSignalSnapshot } = await import('./terminal-bot-signal');
  try {
    const saved = await (db as any).from('terminal_bot_signals').upsert({ key: BOT_SIGNAL_KEY, payload: botSignalSnapshot(trades, now, events), updated_at: new Date(now).toISOString() }, { onConflict: 'key' });
    if (saved.error) console.error('[terminal-emails] Bot signal snapshot not saved');
  } catch { console.error('[terminal-emails] Bot signal snapshot not saved'); }
  if (!trades.length) {
    console.info('[terminal-emails]', { outcome: 'no-confirmed-trades', sent: 0 });
    return { sent: 0 };
  }
  const { sendTemplateEmail } = await import('./email-templates/send-email');
  let sent = 0;
  const counts = { eligibleAccounts: 0, jobs: 0, duplicateClaims: 0, unconfirmedAccounts: 0, suppressed: 0, failed: 0 };
  let after = '00000000-0000-0000-0000-000000000000';
  for (;;) {
    const page = await db.from('user_subscriptions').select('user_id,plan_id,status,is_trial,trial_ends_at,current_period_end,current_period_start,created_at')
      .neq('plan_id', 'free').in('status', ['active', 'trialing']).gt('user_id', after).order('user_id').limit(100);
    if (page.error) throw new Error('Terminal email audience lookup failed');
    const subscriptions = page.data ?? [];
    const prefs = subscriptions.length ? await db.from('terminal_entry_email_preferences').select('user_id,enabled,enabled_at')
      .in('user_id', subscriptions.map(sub => sub.user_id)) : { data: [], error: null };
    if (prefs.error) throw new Error('Terminal email preference lookup failed');
    // Three recipient lanes; their two-request eligibility rechecks fit the six-fetch limit.
    for (let offset = 0; offset < subscriptions.length; offset += 3) {
      await Promise.all(subscriptions.slice(offset, offset + 3).map(async sub => {
        const pref = (prefs.data ?? []).find(p => p.user_id === sub.user_id);
        if (!terminalEmailAudience(sub, pref ?? null, now)) return;
        counts.eligibleAccounts++;
        const since = new Date(Math.max(Date.parse(TERMINAL_EMAILS_STARTED_AT), Date.parse(pref?.enabled_at ?? sub.current_period_start ?? sub.created_at))).toISOString();
        const jobs = [
          ...trades.filter(t => entryEmailEligible(t, true, since, now) && terminalEntryAllowed(t, now, events)).map(trade => ({
            claimAt: new Date(trade.entryT).toISOString(), template: 'terminal-entry',
            eligible: (since: string, now: number) => entryEmailEligible(trade, true, since, now) && terminalEntryAllowed(trade, now, events),
            data: () => combinedEntryEmail(trade), key: `terminal-xau-30m-${sub.user_id}-${trade.entryT}`,
          })),
          ...trades.filter(t => breakevenEmailEligible(t, true, since, now, forming ? forming.time * 1000 : undefined)).map(trade => ({
            claimAt: breakevenClaimAt(trade), template: 'terminal-breakeven',
            eligible: (since: string, now: number) => breakevenEmailEligible(trade, true, since, now, forming ? forming.time * 1000 : undefined),
            data: () => breakevenEmail(trade), key: `terminal-xau-30m-be-${sub.user_id}-${trade.entryT}`,
          })),
          ...trades.flatMap(trade => (trade.rrMilestones ?? []).filter(m => m.r >= 2 && rrEmailEligible(m, true, since, now)).map(m => ({
            claimAt: rrClaimAt(trade, m.r), template: 'terminal-rr',
            eligible: (since: string, now: number) => rrEmailEligible(m, true, since, now),
            data: () => rrEmail(trade, m.r), key: `terminal-xau-30m-rr-${sub.user_id}-${trade.entryT}-${m.r}`,
          }))),
          ...trades.filter(t => exitEmailEligible(t, true, since, now)).map(trade => ({
            claimAt: exitClaimAt(trade), template: 'terminal-exit',
            eligible: (since: string, now: number) => exitEmailEligible(trade, true, since, now),
            data: () => exitEmail(trade), key: `terminal-xau-30m-exit-${sub.user_id}-${trade.exitT}`,
          })),
        ];
        // Urgent closure comes before milestone/entry mail, with no artificial waits.
        jobs.sort((a, b) => Number(b.template === 'terminal-exit') - Number(a.template === 'terminal-exit'));
        if (!jobs.length) return;
        counts.jobs += jobs.length;
        const user = await db.auth.admin.getUserById(sub.user_id);
        const email = user.data.user?.email;
        if (user.error) throw new Error('Terminal email recipient lookup failed');
        if (!email || !user.data.user?.email_confirmed_at) { counts.unconfirmedAccounts++; return; }
        for (const job of jobs) {
          const claim = await db.rpc('claim_terminal_entry_email', { _user_id: sub.user_id, _entry_at: job.claimAt });
          if (claim.error) throw new Error('Terminal email claim failed');
          if (!claim.data) { counts.duplicateClaims++; continue; }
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
          } catch (error) { console.error('[terminal-emails] Delivery failed', error); }
          if (status === 'suppressed') counts.suppressed++;
          if (status === 'failed') counts.failed++;
          const saved = await db.from('terminal_entry_email_deliveries').update({ status, updated_at: new Date().toISOString() }).eq('user_id', sub.user_id).eq('entry_at', job.claimAt);
          if (saved.error) throw new Error('Terminal email delivery recording failed');
        }
      }));
    }
    if (subscriptions.length < 100) break;
    after = subscriptions.at(-1)!.user_id;
  }
  console.info('[terminal-emails] Completed', { sent, ...counts });
  if (counts.failed) throw new Error('Terminal email delivery failed; see scan logs');
  return { sent };
}
