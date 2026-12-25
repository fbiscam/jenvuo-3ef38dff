// Public server function: log an error into public.error_log.
// Callable without auth so guest sessions can also report errors.
// Untrusted browser reports cannot modify trusted incident groups.

import { createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { clientErrorInput, clientErrorRecord } from './client-error'

type LogErrorInput = {
  message: string
  stack?: string | null
  route?: string | null
  mechanism?: string | null
  severity?: 'error' | 'warning' | 'info'
  source?: 'client' | 'server' | 'cron'
  metadata?: Record<string, unknown>
}

export const logError = createServerFn({ method: 'POST' })
  .inputValidator((data: LogErrorInput) => clientErrorInput.parse(data))
  .handler(async ({ data }) => {
    try {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
      const ua = getRequestHeader('user-agent') ?? null
      const { error } = await supabaseAdmin.from('error_log').insert(
        clientErrorRecord(data, crypto.randomUUID(), ua),
      )
      if (error) return { ok: false as const, error: 'Could not record this report.' }
      return { ok: true as const }

    } catch {
      // Never let error logging cause its own error loop.
      return { ok: false as const, error: 'Could not record this report.' }
    }
  })
