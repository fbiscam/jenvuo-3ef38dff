import { createServerFn } from '@tanstack/react-start'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'
import { validateApiKeyOptions } from './api-key-policy'

export type ExtensionKeyRow = {
  id: string
  name: string
  key_prefix: string
  last_used_at: string | null
  revoked_at: string | null
  created_at: string
  allowed_models: string[] | null
  expires_at: string | null
  rpm_limit: number | null
  token_limit: number | null
  tokens_used: number
}

export type ExtensionKeyAccess = { plan: string; planName: string; keyLimit: number; balance: number; wallet: number; active: boolean }

async function readAccess(client: any, userId: string): Promise<ExtensionKeyAccess> {
  const [{ data: sub }, { data: balance }] = await Promise.all([
    client.from('user_subscriptions').select('plan_id,status,is_trial,trial_ends_at,current_period_end').eq('user_id', userId).maybeSingle(),
    client.from('credit_balances').select('balance').eq('user_id', userId).maybeSingle(),
  ])
  const expiry = sub?.trial_ends_at || sub?.current_period_end
  const trialValid = !sub?.is_trial || (Boolean(expiry) && new Date(expiry).getTime() > Date.now())
  const active = Boolean(sub && (sub.status === 'active' || sub.status === 'trialing') && trialValid)
  const planId = active ? String(sub.plan_id || 'free') : 'free'
  const { data: plan } = await client.from('plans').select('name,wallet_usd,extension_key_limit').eq('id', planId).maybeSingle()
  return { plan: planId, planName: String(plan?.name ?? 'Free'), keyLimit: Number(plan?.extension_key_limit ?? 0), balance: Number(balance?.balance ?? 0), wallet: Number(plan?.wallet_usd ?? 0), active }
}

export const listExtensionKeys = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const client = context.supabase as any
    const [{ data, error }, access] = await Promise.all([client
      .from('extension_api_keys')
      .select('id,name,key_prefix,last_used_at,revoked_at,created_at,allowed_models,expires_at,rpm_limit,token_limit,tokens_used')
      .eq('user_id', context.userId)
      .order('created_at', { ascending: false }), readAccess(client, context.userId)])
    if (error) return { ok: false as const, error: error.message, keys: [] as ExtensionKeyRow[], access }
    return { ok: true as const, keys: (data ?? []) as ExtensionKeyRow[], access }
  })

export const createExtensionKey = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const obj = (d ?? {}) as { name?: string; allowedModels?: unknown; expiresAt?: unknown; rpmLimit?: unknown; tokenLimit?: unknown }
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 60) : ''
    return { name: name || 'Extension key', ...validateApiKeyOptions(obj) }
  })
  .handler(async ({ data, context }) => {
    const { idActionBlock } = await import('./id-gate.server')
    const idBlocked = await idActionBlock(context.userId)
    if (idBlocked) return { ok: false as const, error: idBlocked }
    const { generateExtensionKey, hashExtensionKey, encryptExtensionKey } = await import('./extension-auth.server')
    const client = context.supabase as any
    const access = await readAccess(client, context.userId)
    if (access.keyLimit < 1) return { ok: false as const, error: 'Your plan does not include API keys. Upgrade to Pro, Elite, or Ultra.' }

    const { count } = await client
      .from('extension_api_keys')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', context.userId)
      .is('revoked_at', null)
    if (typeof count === 'number' && count >= access.keyLimit) {
      return { ok: false as const, error: `Your ${access.planName} plan allows ${access.keyLimit} active key${access.keyLimit === 1 ? '' : 's'}. Revoke one first.` }
    }

    const raw = generateExtensionKey()
    const key_hash = await hashExtensionKey(raw)
    const key_ciphertext = await encryptExtensionKey(raw)

    const { error } = await client.from('extension_api_keys').insert({
      user_id: context.userId,
      name: data.name,
      key_prefix: raw.slice(0, 18),
      key_hash,
      key_ciphertext,
      allowed_models: data.allowedModels,
      expires_at: data.expiresAt,
      rpm_limit: data.rpmLimit,
      token_limit: data.tokenLimit,
    })
    if (error) return { ok: false as const, error: error.message }

    // Stored hashed for auth and AES-encrypted so only the owner can copy it again.
    return { ok: true as const, key: raw }
  })

export const revealExtensionKey = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const obj = (d ?? {}) as { id?: string; trustedToken?: unknown }
    if (!obj.id || typeof obj.id !== 'string') throw new Error('Key id is required.')
    const trustedToken = typeof obj.trustedToken === 'string' && obj.trustedToken.length >= 16 && obj.trustedToken.length <= 200 ? obj.trustedToken : null
    return { id: obj.id, trustedToken }
  })
  .handler(async ({ data, context }) => {
    // Showing a saved key needs the same second sign-in step the dashboard asks for.
    const { secondStepBlock } = await import('./two-factor.server')
    const blocked = await secondStepBlock({ userId: context.userId, claims: context.claims as Record<string, unknown>, trustedToken: data.trustedToken })
    if (blocked) return { ok: false as const, error: blocked }
    const { data: row } = await (context.supabase as any)
      .from('extension_api_keys')
      .select('key_ciphertext,revoked_at')
      .eq('id', data.id)
      .eq('user_id', context.userId)
      .maybeSingle()
    if (!row) return { ok: false as const, error: 'API key not found.' }
    if (row.revoked_at) return { ok: false as const, error: 'This key is revoked.' }
    if (!row.key_ciphertext) return { ok: false as const, error: 'This older key cannot be copied again. Create a new key.' }
    try {
      const { decryptExtensionKey } = await import('./extension-auth.server')
      return { ok: true as const, key: await decryptExtensionKey(row.key_ciphertext) }
    } catch {
      return { ok: false as const, error: 'Could not read this key. Create a new key.' }
    }
  })

export const revokeExtensionKey = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const obj = (d ?? {}) as { id?: string }
    if (!obj.id || typeof obj.id !== 'string') throw new Error('Key id is required.')
    return { id: obj.id }
  })
  .handler(async ({ data, context }) => {
    const { error } = await (context.supabase as any)
      .from('extension_api_keys')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', data.id)
      .eq('user_id', context.userId)
    if (error) return { ok: false as const, error: error.message }
    return { ok: true as const }
  })

export const deleteExtensionKey = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const obj = (d ?? {}) as { id?: string }
    if (!obj.id || typeof obj.id !== 'string') throw new Error('Key id is required.')
    return { id: obj.id }
  })
  .handler(async ({ data, context }) => {
    const client = context.supabase as any
    const { data: key, error: lookupError } = await client
      .from('extension_api_keys')
      .select('id,revoked_at')
      .eq('id', data.id)
      .eq('user_id', context.userId)
      .maybeSingle()

    if (lookupError) return { ok: false as const, error: lookupError.message }
    if (!key) return { ok: false as const, error: 'API key not found.' }
    if (!key.revoked_at) return { ok: false as const, error: 'Revoke this API key before deleting it permanently.' }

    const { error } = await client
      .from('extension_api_keys')
      .delete()
      .eq('id', data.id)
      .eq('user_id', context.userId)
      .not('revoked_at', 'is', null)

    if (error) return { ok: false as const, error: error.message }
    return { ok: true as const }
  })

export const renameExtensionKey = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const obj = (d ?? {}) as { id?: string; name?: string }
    if (!obj.id || typeof obj.id !== 'string') throw new Error('Key id is required.')
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 60) : ''
    if (!name) throw new Error('Key name is required.')
    return { id: obj.id, name }
  })
  .handler(async ({ data, context }) => {
    const { error } = await (context.supabase as any)
      .from('extension_api_keys')
      .update({ name: data.name })
      .eq('id', data.id)
      .eq('user_id', context.userId)
    if (error) return { ok: false as const, error: error.message }
    return { ok: true as const }
  })

// Rotate = issue a fresh secret under the same name, then revoke the old one.
export const rotateExtensionKey = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => {
    const obj = (d ?? {}) as { id?: string }
    if (!obj.id || typeof obj.id !== 'string') throw new Error('Key id is required.')
    return { id: obj.id }
  })
  .handler(async ({ data, context }) => {
    const { idActionBlock } = await import('./id-gate.server')
    const idBlocked = await idActionBlock(context.userId)
    if (idBlocked) return { ok: false as const, error: idBlocked }
    const client = context.supabase as any
    const access = await readAccess(client, context.userId)
    if (!access.active || access.plan === 'free' || access.keyLimit < 1) return { ok: false as const, error: 'Upgrade to Pro, Elite, or Ultra to rotate API keys.' }
    const { data: old } = await client
      .from('extension_api_keys')
      .select('id,name,revoked_at,allowed_models,expires_at,rpm_limit,token_limit')
      .eq('id', data.id)
      .eq('user_id', context.userId)
      .maybeSingle()
    if (!old) return { ok: false as const, error: 'API key not found.' }
    if (old.revoked_at) return { ok: false as const, error: 'This key is already disabled.' }

    const { generateExtensionKey, hashExtensionKey, encryptExtensionKey } = await import('./extension-auth.server')
    const raw = generateExtensionKey()
    const { error: insertError } = await client.from('extension_api_keys').insert({
      user_id: context.userId,
      name: old.name,
      allowed_models: old.allowed_models,
      expires_at: old.expires_at,
      rpm_limit: old.rpm_limit,
      token_limit: old.token_limit,
      key_prefix: raw.slice(0, 18),
      key_hash: await hashExtensionKey(raw),
      key_ciphertext: await encryptExtensionKey(raw),
    })
    if (insertError) return { ok: false as const, error: insertError.message }
    const { error } = await client
      .from('extension_api_keys')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', old.id)
      .eq('user_id', context.userId)
    if (error) return { ok: false as const, error: error.message }
    return { ok: true as const, key: raw }
  })
