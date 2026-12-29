import { createWorkflow } from '@lovable.dev/workflows-sdk';
import { z } from 'zod';
export const goldSignals = createWorkflow({
  id: 'gold-signals', version: 'v1',
  description: 'Archives new Gold 30M current-rule candle simulations while preserving original issued history.',
  input: z.object({}), output: z.object({ trades: z.number(), caughtUp: z.boolean() }),
}).handler(async ctx => {
  return await ctx.step('refresh-gold-signals', async () => {
    const { refreshGoldSignals } = await import('../../gold-signals.server');
    const result = await refreshGoldSignals();
    if (result.error) throw new Error(result.error);
    return { trades: result.trades.length, caughtUp: !result.stale };
  }, { retry: { maxAttempts: 2, backoff: 'exponential', baseMs: 1000 }, meta: {
    title: 'Archive Gold signals',
    description: `Updates the Gold 30-minute current-rule simulation from closed Terminal candles.
- Applies Gold Pakistan-time entry pauses, the large-body and spike filters, and existing exits.
- Keeps every accepted simulation permanently, including losses, separately from original issued history.
- Processes a bounded catch-up and does not place orders or send emails.`,
  } });
});
