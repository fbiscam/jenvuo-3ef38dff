import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requiresAuthChallenge, type AuthChallengeAction } from './auth-challenge'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'

import {
  createRecoveryOtp,
  createSignupOtp,
  checkSignupOtp,
  verifyRecoveryOtp,
  verifySignupOtp,
} from './custom-auth.server'

const siteUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((url) => /^https?:\/\//i.test(url), 'Invalid site URL')
  .optional()

const turnstileTokenSchema = z.string().trim().max(2048).optional().nullable()

async function onPreviewHost() {
  const { isPreviewHost } = await import('./turnstile')
  const { getRequest } = await import('@tanstack/react-start/server')
  try { return isPreviewHost(new URL(getRequest().url).hostname) } catch { return false }
}

async function passTurnstile(token: string | null | undefined, action: AuthChallengeAction = 'signup') {
  if (!requiresAuthChallenge(action)) return { ok: true as const }
  if (await onPreviewHost()) return { ok: true as const }
  const { checkTurnstile } = await import('./turnstile')
  const { readClientIp } = await import('./request-meta.server')
  return checkTurnstile({ secret: process.env.TURNSTILE_SECRET_KEY, token, ip: readClientIp() })
}

/** Public Cloudflare site key for the sign-in/sign-up check (null = check off). */
export const getTurnstileSiteKey = createServerFn({ method: 'GET' }).handler(async () => {
  if (await onPreviewHost()) return { siteKey: null }
  const key = process.env.TURNSTILE_SITE_KEY?.trim()
  return { siteKey: key && process.env.TURNSTILE_SECRET_KEY?.trim() ? key : null }
})

/** Legacy RPC name retained; login uses password/MFA checks without a Cloudflare challenge. */
export const signInWithTurnstile = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        password: z.string().min(1).max(72),
        turnstileToken: turnstileTokenSchema,
        secondStep: z.enum(['email']).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const check = await passTurnstile(data.turnstileToken, 'password-login')
    if (!check.ok) return { ok: false as const, error: check.error, captcha: true }
    const { passwordSignInWithSecondStep } = await import('./custom-auth.server')
    const res = await passwordSignInWithSecondStep(data.email, data.password, data.secondStep)
    return res.ok ? res : { ...res, captcha: false }
  })

/** Second step after a correct password when the account has email codes on. */
export const finishSignInWithEmailCode = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        password: z.string().min(1).max(72),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const { finishPasswordSignInWithCode } = await import('./custom-auth.server')
      return await finishPasswordSignInWithCode(data.email, data.password, data.code)
    } catch {
      return { ok: false as const, error: 'Could not finish signing in. Try again.' }
    }
  })

/** Second step after a correct password when the member picks the authenticator app instead of the email code. */
export const finishSignInWithAuthenticator = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        password: z.string().min(1).max(72),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your authenticator app'),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const { finishPasswordSignInWithAuthenticator } = await import('./custom-auth.server')
      return await finishPasswordSignInWithAuthenticator(data.email, data.password, data.code)
    } catch {
      return { ok: false as const, error: 'Could not finish signing in. Try again.' }
    }
  })

/** Sends a one-time sign-in code (no password). Always answers the same so it can't reveal who has an account. */
export const requestLoginCode = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        turnstileToken: turnstileTokenSchema,
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const check = await passTurnstile(data.turnstileToken, 'code-login')
    if (!check.ok) return { ok: false as const, error: check.error }
    try {
      const { findUserByEmail, sendPurposeCode } = await import('./custom-auth.server')
      const user = await findUserByEmail(data.email.toLowerCase())
      if (user) await sendPurposeCode(data.email, 'login')
      return { ok: true as const }
    } catch {
      return { ok: false as const, error: 'Could not send the code. Try again.' }
    }
  })

export const signInWithLoginCode = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      const { codeSignIn } = await import('./custom-auth.server')
      return await codeSignIn(data.email, data.code)
    } catch {
      return { ok: false as const, error: 'Could not sign you in. Request a new code.' }
    }
  })

/** Public sign-up is open (free trial: see free-trial.ts); abuse checks run in custom-auth.server.ts. */
export const SIGNUP_CLOSED = true
export const SIGNUP_CLOSED_MESSAGE = 'Sign-up is closed. Apply for the Founding Program at jenvu.com/founding; approved members get their account by email.'

export const requestSignupOtp = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        siteUrl: siteUrlSchema,
        fingerprint: z.string().trim().min(32, 'Device verification failed. Refresh the page and try again.').max(128),
        turnstileToken: turnstileTokenSchema,
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (SIGNUP_CLOSED) return { ok: false as const, error: SIGNUP_CLOSED_MESSAGE }
    try {
      const check = await passTurnstile(data.turnstileToken)
      if (!check.ok) return { ok: false as const, error: check.error }
      const { turnstileToken: _t, ...input } = data
      const { readClientIp, readTrustedCountry, readUserAgent } = await import('./request-meta.server')
    const ua = readUserAgent()
      await createSignupOtp({ ...input, ip: readClientIp(), country: readTrustedCountry(), fingerprint: input.fingerprint, userAgent: ua })
      return { ok: true as const }
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : 'Could not send code.' }
    }
  })

/** Email sign-up step 2: check the code before the name/password step (code is used up only at confirm). */
export const checkSignupCode = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (SIGNUP_CLOSED) return { ok: false as const, error: SIGNUP_CLOSED_MESSAGE }
    try {
      return await checkSignupOtp(data)
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : 'Verification failed. Try again.' }
    }
  })

export const confirmSignupOtp = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
        password: z.string().min(8, 'Password must be at least 8 characters').max(72),
        fullName: z.string().trim().min(1, 'Name is required').max(100),
        emailUpdates: z.boolean().optional(),
        fingerprint: z.string().trim().min(32, 'Device verification failed. Refresh the page and try again.').max(128),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (SIGNUP_CLOSED) return { ok: false as const, error: SIGNUP_CLOSED_MESSAGE }
    const { readClientIp, readTrustedCountry, readUserAgent } = await import('./request-meta.server')
    const ua = readUserAgent()
    return verifySignupOtp({ ...data, ip: readClientIp(), country: readTrustedCountry(), fingerprint: data.fingerprint, userAgent: ua })
  })

export const requestRecoveryOtp = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        siteUrl: siteUrlSchema,
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    try {
      await createRecoveryOtp(data)
      return { ok: true as const }
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : 'Could not send code.' }
    }
  })

export const confirmRecoveryOtp = createServerFn({ method: 'POST' })
  .inputValidator((data) =>
    z
      .object({
        email: z.string().trim().email('Enter a valid email').max(255),
        code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code from your email'),
        siteUrl: siteUrlSchema,
      })
      .parse(data),
  )
  .handler(async ({ data }) => verifyRecoveryOtp(data))
/** Google/Lovable sessions must match an approved mailbox, even when public signup is closed. */
export const completeSocialSignup = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        fingerprint: z.string().trim().min(32, 'Device verification failed. Refresh the page and try again.').max(128),
      })
      .parse(data),
  )
  .handler(async ({ context }) => {
    const { checkApprovedSocialLogin } = await import('./social-login.server')
    return checkApprovedSocialLogin(context.supabase, context.userId)
  })

/** Dashboard guard also validates social sessions that bypass the sign-in page. */
export const checkSocialLoginAccess = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { checkApprovedSocialLogin } = await import('./social-login.server')
    return checkApprovedSocialLogin(context.supabase, context.userId)
  })
