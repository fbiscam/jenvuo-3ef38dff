import { it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { render } from '@react-email/render';
import { advanceBreakeven } from './chart/breakeven';
import { terminalEntryAllowed, rrEmail, rrClaimAt, rrEmailEligible, exitEmailEligible, exitEmail, ENTRY_STEP_MS, exitClaimAt } from './terminal-entry-email';
import type { SwingEntryTrade } from './chart/swing-entry-history';
import type { FFEvent } from './news-calendar.server';
import { template } from './email-templates/terminal-rr';

const at = Date.parse('2026-12-30T05:00:00Z');
const trade = (): SwingEntryTrade => ({ t: at - ENTRY_STEP_MS, entryT: at, side: 'BUY', entry: 100, sl: 90, initialSl: 90 });
const entryAt = (iso: string) => ({ ...trade(), entryT: Date.parse(iso) - ENTRY_STEP_MS });
const news = (iso: string, country = 'USD', impact = 'High'): FFEvent => ({ date: iso, country, impact, title: 'Release' });

it('Gold entry emails obey both PKT windows at exact boundaries, including the reported 12:30 SELL', () => {
  for (const [iso, allowed] of [
    ['2026-12-30T18:59:59Z', true], ['2026-12-30T19:00:00Z', false],
    ['2026-12-30T00:59:59Z', false], ['2026-12-30T01:00:00Z', true],
    ['2026-12-30T06:59:59Z', true], ['2026-12-30T07:00:00Z', false],
    ['2026-12-30T09:59:59Z', false], ['2026-12-30T10:00:00Z', true],
  ] as const) assert.equal(terminalEntryAllowed(entryAt(iso), Date.parse(iso), []), allowed, iso);
  assert.equal(terminalEntryAllowed({ ...entryAt('2026-12-30T07:30:00Z'), side: 'SELL' }, Date.parse('2026-12-30T07:40:00Z'), []), false);
  assert.equal(terminalEntryAllowed(entryAt('2026-12-30T06:30:00Z'), Date.parse('2026-12-30T07:01:00Z'), []), false);
});

it('weekly-open wait remains blocked without changing the two-hour rule', () => {
  const iso = '2026-12-27T22:30:00Z';
  assert.equal(terminalEntryAllowed(entryAt(iso), Date.parse(iso), []), false);
});

it('USD high-impact blackout is inclusive ±30 minutes; other news does not veto entry', () => {
  const release = '2026-12-30T13:30:00Z';
  for (const [minutes, allowed] of [[-31, true], [-30, false], [0, false], [30, false], [31, true]] as const) {
    const time = Date.parse(release) + minutes * 60000;
    assert.equal(terminalEntryAllowed({ ...trade(), entryT: time - ENTRY_STEP_MS }, time, [news(release)]), allowed);
  }
  const time = Date.parse(release);
  const t = { ...trade(), entryT: time - ENTRY_STEP_MS };
  assert.equal(terminalEntryAllowed(t, time, [news(release, 'EUR'), news(release, 'USD', 'Low')]), true);
  assert.equal(terminalEntryAllowed(t, time, null), false);
  assert.equal(terminalEntryAllowed(t, time, [news('invalid')]), false);
});

it('news between confirmation and a delayed send also blocks new entry mail', () => {
  const close = Date.parse('2026-12-30T12:59:00Z');
  const t = { ...trade(), entryT: close - ENTRY_STEP_MS };
  assert.equal(terminalEntryAllowed(t, close + 120000, [news('2026-12-30T13:30:00Z')]), false);
});

it('all attained integer R touches are first-recorded once, without a 3R/4R cap', () => {
  const t = trade();
  advanceBreakeven(t, { t: at + ENTRY_STEP_MS, o: 100, h: 175, l: 99, c: 172 }, true, true);
  assert.deepEqual(t.rrMilestones?.map(m => m.r), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(t.sl, 160);
  const first = t.rrMilestones?.map(m => ({ ...m }));
  advanceBreakeven(t, { t: at + ENTRY_STEP_MS, o: 100, h: 175, l: 99, c: 172 }, true, true);
  assert.deepEqual(t.rrMilestones, first);
  advanceBreakeven(t, { t: at + 2 * ENTRY_STEP_MS, o: 172, h: 203, l: 165, c: 199 }, true, true);
  assert.equal(t.rrMilestones?.at(-1)?.r, 10);
  assert.equal(t.sl, 190);
});

it('SL-first candles and later post-exit highs cannot invent RR milestones', () => {
  const t = trade();
  advanceBreakeven(t, { t: at + ENTRY_STEP_MS, o: 100, h: 150, l: 89, c: 120 }, false, true);
  assert.equal(t.exitReason, 'SL'); assert.equal(t.rrMilestones, undefined);
  advanceBreakeven(t, { t: at + 2 * ENTRY_STEP_MS, o: 120, h: 220, l: 110, c: 210 }, false, true);
  assert.equal(t.rrMilestones, undefined);
});

it('RR messages retain 70/30 and never advise moving a tighter SL backward, BUY and SELL', () => {
  assert.equal(rrEmail(trade(), 2).sl, '110.00');
  assert.equal(rrEmail(trade(), 4).sl, '130.00');
  assert.equal(rrEmail({ ...trade(), sl: 150, lockedR: 5 }, 2).sl, '150.00');
  assert.equal(rrEmail({ ...trade(), side: 'SELL', initialSl: 110, sl: 110 }, 4).sl, '70.00');
  assert.equal(rrEmail(trade(), 4).partialClosePercent, 70);
  assert.equal(rrEmail(trade(), 4).remainingPercent, 30);
});

it('RR claim keys are stable per trade/milestone and distinct from entry, exit and +1R', () => {
  const t = { ...trade(), breakevenT: at + ENTRY_STEP_MS, exitT: at + 2 * ENTRY_STEP_MS };
  const claims = [new Date(at).toISOString(), exitClaimAt(t), ...Array.from({ length: 10 }, (_, i) => rrClaimAt(t, i + 1))];
  assert.equal(new Set(claims).size, claims.length);
  assert.equal(rrClaimAt(t, 4), rrClaimAt({ ...t, sl: 130 }, 4));
});

it('later opt-in can claim a newly attained RR on an older trade', () => {
  const enabled = at + 3 * ENTRY_STEP_MS;
  const milestone = { r: 2, t: at + 4 * ENTRY_STEP_MS, live: true };
  const t = { ...trade(), rrMilestones: [milestone] };
  assert.equal(rrEmailEligible(milestone, true, new Date(enabled).toISOString(), milestone.t + 1000), true);
  assert.ok(Date.parse(rrClaimAt(t, 2)) >= enabled);
});

it('RR and every exit reason continue inside a pause/news window, respect opt-out and consent', () => {
  const t = Date.parse('2026-12-30T07:30:00Z');
  const since = new Date(at).toISOString();
  assert.equal(rrEmailEligible({ t, live: true }, true, since, t + 1000), true);
  assert.equal(rrEmailEligible({ t, live: true }, false, since, t + 1000), false);
  assert.equal(rrEmailEligible({ t, live: true }, true, new Date(t + 2000).toISOString(), t + 1000), false);
  assert.equal(rrEmailEligible({ t, live: false }, true, since, t + 1000), false);
  assert.equal(rrEmailEligible({ t, live: false }, true, since, t + ENTRY_STEP_MS), true);
  for (const reason of ['SL', 'Breakeven', 'Trailing stop', 'Fresh swing', 'Opposite entry'] as const) {
    const exited = { ...trade(), exitT: t, exitOnForming: true, exitReason: reason };
    assert.equal(exitEmailEligible(exited, true, since, t + 1000), true);
    assert.equal(exitEmailEligible(exited, false, since, t + 1000), false);
    if (reason === 'Trailing stop') assert.equal(exitEmail(exited).label, reason);
  }
});

it('RR template includes attained R, current protective SL and closed-trade warning', async () => {
  const data = rrEmail({ ...trade(), exitT: at + ENTRY_STEP_MS, exitReason: 'Trailing stop' }, 7);
  const html = (await render(createElement(template.component, data))).replace(/<!--.*?-->/gs, '');
  assert.match(html, /\+7R/); assert.match(html, /160\.00/);
  assert.match(html, /70%/); assert.match(html, /30%/); assert.match(html, /Do not reopen/);
});