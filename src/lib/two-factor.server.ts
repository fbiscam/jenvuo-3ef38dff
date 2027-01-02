import { securityHoldUntil } from './two-factor'

/** End of the 24h hold after a server-recorded new-device sign-in (ms), or null. */
export async function readSecurityHold(userId: string): Promise<number | null> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data } = await (supabaseAdmin as any)
    .from('login_events')
    .select('is_new,created_at')
    .eq('user_id', userId)
    .eq('is_new', true)
    .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
    .limit(20)
  return securityHoldUntil((data ?? []) as { is_new: boolean; created_at: string }[], Date.now())
}

/** The account's own email, only when the auth service has confirmed it. Token claims alone are not proof. */
export async function verifiedAccountEmail(userId: string): Promise<string | null> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const { data } = await supabaseAdmin.auth.admin.getUserById(userId)
  const user = data?.user as { email?: string | null; email_confirmed_at?: string | null; confirmed_at?: string | null } | null | undefined
  if (!user?.email || !(user.email_confirmed_at ?? user.confirmed_at)) return null
  return user.email.trim().toLowerCase()
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Server copy of the dashboard's second-step gate, for actions that hand out secrets.
 * Returns the message to show when this session still owes a second step, or null.
 */
export async function secondStepBlock(input: { userId: string; claims: Record<string, unknown> | null | undefined; trustedToken?: string | null }): Promise<string | null> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const admin = supabaseAdmin as any
  const message = 'Sign in again and finish your second sign-in step, then try again.'
  const claims = input.claims ?? {}

  const aal2 = claims['aal'] === 'aal2'
  let authenticatorOn = false
  let trusted = false
  if (!aal2) {
    const { data, error } = await supabaseAdmin.auth.admin.mfa.listFactors({ userId: input.userId })
    if (error) return message
    authenticatorOn = (data?.factors ?? []).some((f: { status?: string }) => f.status === 'verified')
    if (authenticatorOn && input.trustedToken) {
      const { data: rows } = await admin
        .from('trusted_devices')
        .select('expires_at')
        .eq('user_id', input.userId)
        .eq('token_hash', await sha256Hex(input.trustedToken))
        .limit(1)
      const row = rows?.[0]
      trusted = !!row && new Date(row.expires_at).getTime() > Date.now()
    }
  }

  const sessionId = String(claims['session_id'] || '')
  if (authenticatorOn && !trusted && sessionId) {
    // A remembered device confirmed by the server for this exact session.
    const { data: mark } = await admin.from('trusted_device_sessions').select('session_id').eq('session_id', sessionId).eq('user_id', input.userId).maybeSingle()
    trusted = !!mark
  }

  const { data: emailOn } = await admin.from('account_email_2fa').select('user_id').eq('user_id', input.userId).maybeSingle()
  let emailVerified = false
  if (emailOn && sessionId) {
    const { data: row } = await admin.from('email_2fa_sessions').select('session_id').eq('session_id', sessionId).eq('user_id', input.userId).maybeSingle()
    emailVerified = !!row
  }
  const { secondStepOwed, sessionMethods } = await import('./two-factor')
  // One passed method is enough when both are on (rule and tests: two-factor.ts).
  const owed = secondStepOwed({
    emailCodeOn: !!emailOn,
    authenticatorOn: aal2 || authenticatorOn,
    methods: sessionMethods(claims as { amr?: unknown }),
    aal2,
    emailVerified,
    trustedDevice: trusted,
  })
  if (owed) return message
  return null
}
