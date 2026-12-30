import { test, expect, mock, spyOn, beforeEach, afterAll } from 'bun:test';

const now = Date.parse('2026-12-30T13:01:00Z');
const userId = '00000000-0000-4000-8000-000000000001';
const since = '2026-12-23T08:45:00Z';
const sub = { user_id: userId, plan_id: 'terminal', status: 'active', is_trial: false,
  current_period_start: since, created_at: since, current_period_end: '2027-01-30T00:00:00Z' };
let trades = [], events = [], calendarFails = false, enabled = true, overlayOptions;
let deliveries = new Map(), messages = [];
let botSnapshots = [];
const clock = spyOn(Date, 'now').mockReturnValue(now);

function query(table) {
  const q = { select() { return q; }, neq() { return q; }, in() { return q; }, gt() { return q; },
    order() { return q; }, limit() { return q; }, eq() { return q; },
    update() { return q; },
    upsert(row) { botSnapshots.push(row); return Promise.resolve({ error: null }); },
    maybeSingle() { return Promise.resolve({ data: table === 'user_subscriptions' ? sub : { enabled, enabled_at: since }, error: null }); },
    then(resolve) { return Promise.resolve({ data: table === 'user_subscriptions' ? [sub]
      : table === 'terminal_entry_email_preferences' ? [{ user_id: userId, enabled, enabled_at: since }] : [], error: null }).then(resolve); },
  };
  return q;
}
mock.module('../integrations/supabase/client.server', () => ({ supabaseAdmin: {
  from: query,
  rpc: async (_name, args) => {
    const key = `${args._user_id}:${args._entry_at}`;
    if (deliveries.has(key)) return { data: false, error: null };
    deliveries.set(key, true); return { data: true, error: null };
  },
  auth: { admin: { getUserById: async () => ({ data: { user: { email: 'synthetic-recipient@example.invalid', email_confirmed_at: since } }, error: null }) } },
} }));
mock.module('./signals/qualification', () => ({ isMarketClosed: () => false }));
mock.module('./gold-analysis.functions', () => ({ loadTerminalChart: async () => ({ stepSeconds: 1800, provider: 'synthetic-test',
  bars: [{ time: Date.parse('2026-12-30T13:00:00Z') / 1000, open: 100, high: 140, low: 99, close: 139, volume: 0 }] }) }));
mock.module('./chart/smc-overlay', () => ({ computeSmcOverlay: (_bars, _price, _forming, opts) => {
  overlayOptions = opts; return { confirmationTrades: trades };
} }));
mock.module('./news-calendar.server', () => ({ loadCalendar: async () => {
  if (calendarFails) throw new Error('Synthetic calendar failure');
  return events;
} }));
mock.module('./email-templates/send-email', () => ({ sendTemplateEmail: async (template, _to, options) => {
  messages.push({ template, data: options.templateData, key: options.idempotencyKey }); return { sent: true };
} }));
const { processTerminalEntryEmails } = await import('./terminal-entry-email.server');

beforeEach(() => { trades = []; events = []; calendarFails = false; enabled = true; deliveries = new Map(); messages = []; botSnapshots = []; });
afterAll(() => clock.mockRestore());
function trade(confirmedAt = '2026-12-30T13:00:00Z') {
  const entryT = Date.parse(confirmedAt) - 1800000;
  return { t: entryT - 1800000, entryT, side: 'SELL', entry: 100, sl: 110, initialSl: 110 };
}

test('scan applies the exact Terminal asset, timeframe and trailing options; paused SELL is never mailed later', async () => {
  trades = [trade('2026-12-30T07:30:00Z')];
  await processTerminalEntryEmails();
  expect(messages).toHaveLength(0);
  expect(botSnapshots.at(-1).payload).toBeNull(); // paused entry is never handed to the MT5 copier
  expect(overlayOptions).toMatchObject({ signalAsset: 'XAUUSD', intervalSeconds: 1800, stepTrailing: true, strict30m: true });
});

test('valid newly confirmed entry sends once across repeated scans', async () => {
  trades = [trade()];
  await processTerminalEntryEmails(); await processTerminalEntryEmails();
  expect(messages.map(m => m.template)).toEqual(['terminal-entry']);
  expect(botSnapshots.at(-1)).toMatchObject({ key: 'xauusd-30m', payload: { side: 'SELL', entry: 100, sl: 110, open: true, entryOk: true } });
});

test('high-impact USD news and calendar failure both prevent entry delivery', async () => {
  trades = [trade()];
  events = [{ country: 'USD', impact: 'High', date: '2026-12-30T13:30:00Z', title: 'Synthetic release' }];
  await processTerminalEntryEmails(); expect(messages).toHaveLength(0);
  events = []; calendarFails = true;
  await processTerminalEntryEmails(); expect(messages).toHaveLength(0);
});

test('exit is first and all RR milestones send once even with news/unavailable calendar', async () => {
  const t = trade('2026-12-30T11:00:00Z');
  trades = [{ ...t, sl: 70, lockedR: 3, breakevenT: Date.parse('2026-12-30T13:00:00Z'),
    exitT: Date.parse('2026-12-30T13:00:00Z'), exit: 70, exitReason: 'Trailing stop', exitOnForming: true,
    rrMilestones: [1, 2, 3, 4].map(r => ({ r, t: Date.parse('2026-12-30T13:00:00Z'), live: true })) }];
  calendarFails = true;
  await processTerminalEntryEmails(); await processTerminalEntryEmails();
  expect(messages.map(m => m.template)).toEqual(['terminal-exit', 'terminal-breakeven', 'terminal-rr', 'terminal-rr', 'terminal-rr']);
  expect(messages.filter(m => m.template === 'terminal-rr').map(m => m.data.r)).toEqual([2, 3, 4]);
  expect(messages.filter(m => m.template === 'terminal-rr').every(m => m.data.sl === '70.00')).toBe(true);
  expect(messages[0].data.label).toBe('Trailing stop');
});

test('opted-out account receives no entry, RR or exit email', async () => {
  enabled = false;
  trades = [{ ...trade(), breakevenT: now - 1000, exitT: now - 1000, exitOnForming: true,
    exitReason: 'SL', rrMilestones: [{ r: 2, t: now - 1000, live: true }] }];
  await processTerminalEntryEmails(); expect(messages).toHaveLength(0);
});

test('a newly entered but already stopped trade sends exit only, never a stale entry command', async () => {
  trades = [{ ...trade(), exitT: now - 1000, exit: 110, exitOnForming: true, exitReason: 'SL' }];
  await processTerminalEntryEmails();
  expect(messages.map(m => m.template)).toEqual(['terminal-exit']);
});