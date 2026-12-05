import { isApprovedFoundingMember } from "./id-gate";

export const SOCIAL_EMAIL_MISMATCH = "Email mismatch. Sign in with the same email that was approved for your Founding application.";

type SocialUser = { app_metadata?: { provider?: unknown; providers?: unknown } };

/** Linked email accounts can also sign in through OAuth; the token records that method. */
export function isSocialLogin(user: SocialUser, methods: string[] = []): boolean {
  return methods.includes("oauth") || ["google", "lovable"].includes(String(user.app_metadata?.provider));
}

export function approvedSocialEmailMatches(
  user: { id: string; email?: string | null; email_confirmed_at?: string | null },
  application: { email: string; status: string; user_id: string | null } | null,
): boolean {
  if (!user.email_confirmed_at || !user.email?.trim() || !application) return false;
  if (!isApprovedFoundingMember(application.status)) return false;
  if (application.user_id && application.user_id !== user.id) return false;
  return user.email.trim().toLowerCase() === application.email.trim().toLowerCase();
}