import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
export const getServiceStatus = createServerFn({ method: 'GET' }).inputValidator((input: unknown) => z.object({ force: z.boolean().default(false) }).default({ force: false }).parse(input)).handler(async ({ data }) => {
  setResponseHeader('Cache-Control', 'no-store');
  const { readServiceStatus } = await import('./service-status.server');
  return readServiceStatus(process.env['SUPABASE_URL'] ?? process.env['VITE_SUPABASE_URL'], process.env['SUPABASE_PUBLISHABLE_KEY'] ?? process.env['VITE_SUPABASE_PUBLISHABLE_KEY'], data.force);
});