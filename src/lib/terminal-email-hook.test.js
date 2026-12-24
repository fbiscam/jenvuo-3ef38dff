import { test, expect, mock } from 'bun:test';

let fail = false;
const scan = mock(async () => {
  if (fail) throw new Error('Simulated scan failure');
  return { sent: 0 };
});
mock.module('./terminal-entry-email.server', () => ({ processTerminalEntryEmails: scan }));
const { Route } = await import('../routes/api/public/hooks/terminal-entry-emails');
const handlers = Route.options.server.handlers;
if (!handlers || typeof handlers === 'function' || typeof handlers.POST !== 'function') throw new Error('Missing POST handler');
const post = handlers.POST;

async function call(token) {
  const prior = process.env['LOVABLE_CRON_SECRET'];
  process.env['LOVABLE_CRON_SECRET'] = 'test-only-cron-credential';
  try {
    return await post({ request: new Request('http://localhost/api/public/hooks/terminal-entry-emails', {
      method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {},
    }) });
  } finally {
    if (prior === undefined) delete process.env['LOVABLE_CRON_SECRET'];
    else process.env['LOVABLE_CRON_SECRET'] = prior;
  }
}

test('unsigned external caller cannot start an email scan', async () => {
  scan.mockClear();
  expect((await call()).status).toBe(401);
  expect(scan).not.toHaveBeenCalled();
});
test('authorized scheduler waits for completion without disclosing account details', async () => {
  fail = false;
  scan.mockClear();
  const result = await call('test-only-cron-credential');
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual({ completed: true });
  expect(scan).toHaveBeenCalledTimes(1);
});
test('failed scan reports failure instead of a misleading accepted response', async () => {
  fail = true;
  try {
    const result = await call('test-only-cron-credential');
    expect(result.status).toBe(500);
    expect(await result.json()).toEqual({ completed: false });
  } finally { fail = false; }
});
