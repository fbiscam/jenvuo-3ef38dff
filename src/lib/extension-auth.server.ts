/**
 * Shared helpers for the Jenvu browser-extension API keys.
 * Keys are shown to the user exactly once; only a SHA-256 hash is stored.
 */

export const EXT_KEY_PREFIX = 'jenvu_ext_'
import { accountAccessFor, PLAN_EXPIRED_MESSAGE, PLAN_REQUIRED_MESSAGE } from './account-access'
import { apiKeyExpired, apiKeyTokensExhausted } from './api-key-policy'

export async function hashExtensionKey(raw: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw.trim()))
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function generateExtensionKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  const body = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `${EXT_KEY_PREFIX}${body}`
}

async function cipherKey(): Promise<CryptoKey> {
  const secret = process.env['API_KEY_ENCRYPTION_SECRET']
  if (!secret) throw new Error('Key encryption is not configured.')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

const toB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b))
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

/** Encrypts a raw API key (AES-GCM) so its owner can copy it again later. */
export async function encryptExtensionKey(raw: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cipherKey(), new TextEncoder().encode(raw)))
  return `${toB64(iv)}.${toB64(ct)}`
}

export async function decryptExtensionKey(payload: string): Promise<string> {
  const [iv, ct] = payload.split('.')
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, await cipherKey(), fromB64(ct))
  return new TextDecoder().decode(pt)
}

export type ExtensionAuthResult =
  | { ok: true; userId: string; keyId: string; name: string; allowedModels: string[] | null; rpmLimit: number | null }
  | { ok: false; status: number; error: string }

/** Validates an API key coming from the extension and marks it as used. */
export async function authenticateExtensionRequest(request: Request): Promise<ExtensionAuthResult> {
  const header = request.headers.get('authorization') || ''
  const raw = (header.replace(/^Bearer\s+/i, '').trim() || request.headers.get('x-jenvu-key') || '').trim()

  if (!raw || !raw.startsWith(EXT_KEY_PREFIX)) {
    return { ok: false, status: 401, error: 'Missing or malformed API key.' }
  }

  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const admin = supabaseAdmin as any
  const keyHash = await hashExtensionKey(raw)

  const { data, error } = await admin
    .from('extension_api_keys')
    .select('id,user_id,name,revoked_at,created_at,allowed_models,expires_at,rpm_limit,token_limit,tokens_used')
    .eq('key_hash', keyHash)
    .maybeSingle()

  if (error) return { ok: false, status: 500, error: 'Key lookup failed.' }
  if (!data) return { ok: false, status: 401, error: 'Invalid API key.' }
  if (data.revoked_at) return { ok: false, status: 401, error: 'This API key was revoked.' }
  if (apiKeyExpired(data.expires_at)) return { ok: false, status: 401, error: 'This API key has expired.' }
  if (apiKeyTokensExhausted(data.token_limit, data.tokens_used)) return { ok: false, status: 429, error: 'This API key reached its total token limit.' }
  if (data.rpm_limit) {
    const since = new Date(Date.now() - 60_000).toISOString()
    const { count } = await admin.from('credit_ledger').select('id', { count: 'exact', head: true }).eq('user_id', data.user_id).filter('metadata->>api_key_id', 'eq', data.id).gte('created_at', since)
    if ((count ?? 0) >= data.rpm_limit) return { ok: false, status: 429, error: 'This API key reached its requests-per-minute limit.' }
  }

  const { data: sub, error: subError } = await admin.from('user_subscriptions').select('plan_id,status,is_trial,trial_ends_at,current_period_end,lapsed_plan_id,lapsed_at').eq('user_id', data.user_id).maybeSingle()
  if (subError) return { ok: false, status: 503, error: "Subscription access could not be checked. Please try again." }
  const access = accountAccessFor(sub)
  if (!access.planActive) return { ok: false, status: 403, error: access.expired ? PLAN_EXPIRED_MESSAGE : PLAN_REQUIRED_MESSAGE }
  const expiry = sub?.is_trial ? sub.trial_ends_at : sub?.current_period_end
  const trialValid = !sub?.is_trial || (Boolean(expiry) && new Date(expiry).getTime() > Date.now())
  const active = Boolean(sub && (sub.status === 'active' || sub.status === 'trialing') && trialValid)
  const planId = active ? String(sub.plan_id || 'free') : 'free'
  const { data: plan } = await admin.from('plans').select('extension_key_limit').eq('id', planId).maybeSingle()
  const keyLimit = Number(plan?.extension_key_limit ?? 0)
  if (keyLimit < 1) return { ok: false, status: 403, error: 'Your plan does not include API access. Upgrade to Pro, Elite, or Ultra.' }
  const { data: allowedKeys } = await admin.from('extension_api_keys').select('id').eq('user_id', data.user_id).is('revoked_at', null).order('created_at', { ascending: false }).limit(keyLimit)
  if (!(allowedKeys ?? []).some((key: any) => key.id === data.id)) return { ok: false, status: 403, error: `This key is outside your ${planId} plan's active-key allowance.` }

  try {
    await admin.from('extension_api_keys').update({ last_used_at: new Date().toISOString() }).eq('id', data.id)
  } catch {
    /* usage bookkeeping must never block the request */
  }

  return { ok: true, userId: data.user_id as string, keyId: data.id as string, name: (data.name as string) || 'Extension key', allowedModels: data.allowed_models ?? null, rpmLimit: data.rpm_limit ?? null }
}

export const EXT_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-jenvu-key, x-request-id, content-type',
  'Access-Control-Max-Age': '86400',
}

export function extJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...EXT_CORS_HEADERS },
  })
}
