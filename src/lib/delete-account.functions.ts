import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

export const deleteMyAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
    const ctx = context as { userId?: string; claims?: { email?: string } }
    const userId = ctx.userId
    if (!userId) throw new Error('Unauthorized')

    // Fetch email so we can also purge email-keyed rows (auth OTPs, alert subs).
    // Only a confirmed address from the account record, never the session claim.
    const { data: owner, error: ownerError } = await supabaseAdmin.auth.admin.getUserById(userId)
    if (ownerError || !owner?.user) throw new Error('Could not confirm your account. Please sign in again.');
    const email: string | undefined = owner?.user?.email_confirmed_at ? owner.user.email ?? undefined : undefined

    // Purge email-keyed leftovers so re-signup with the same email starts fresh.
    if (email) {
      const normalized = email.toLowerCase()
      const cleanups = await Promise.all([
        supabaseAdmin.from('custom_auth_otps').delete().eq('email', normalized),
        supabaseAdmin.from('signal_alert_subscribers').delete().eq('email', normalized),
      ])
      if (cleanups.some(result => result.error)) throw new Error("Could not finish account cleanup. Please try again.")
    }

    // Delete the auth user — FKs cascade and wipe:
    //   profiles, saved_signals, alert_preferences, trade_journal,
    //   user_subscriptions, credit_balances, credit_ledger, credit_lots, voice_history.
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId)
    if (error) {
      console.error('deleteMyAccount failed', error)
      throw new Error(error.message || 'Failed to delete account')
    }


    return { success: true }
  })
