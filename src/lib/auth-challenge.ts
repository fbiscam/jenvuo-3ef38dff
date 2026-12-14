/** Login retains password/MFA and code throttling, but never asks for CAPTCHA. */
export type AuthChallengeAction = 'password-login' | 'code-login' | 'signup'

export function requiresAuthChallenge(action: AuthChallengeAction): boolean {
  return action === 'signup'
}