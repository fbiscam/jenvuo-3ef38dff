import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordLogin } from "@/lib/login-alert.functions";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAutoCloseTrades } from "@/hooks/useAutoCloseTrades";
import { verifyTrustedDevice } from "@/lib/trusted-devices.functions";
import { restoreSharedSession, authSignInUrl, signOutAndRedirect, endAuthSession } from "@/lib/cross-domain-session";
import { checkSocialLoginAccess } from "@/lib/custom-auth.functions";
import { isSocialLogin, SOCIAL_EMAIL_MISMATCH } from "@/lib/social-login";
import { checkEmailSecondStep } from "@/lib/two-factor.functions";
import { readTokenClaims, sessionMethods } from "@/lib/two-factor";

const TRUSTED_DEVICE_KEY = (uid: string) => `mfa_trusted_device:${uid}`;

// In-memory per-tab cache so navigating between dashboard pages doesn't
// re-run any async auth checks (which caused a visible page flash while
// beforeLoad awaited the network).
let verifiedUserId: string | null = null;
let trustedDeviceVerified: string | null = null;
let planCheckedUserId: string | null = null;
let emailStepCheckedSession: string | null = null;

/**
 * Accounts with email codes on: a password session that skipped the emailed
 * code (e.g. signed in outside the sign-in page) is signed out. Only asks the
 * server when the token says email codes are on and the sign-in used a password.
 */
async function owesEmailCode(session: { access_token: string; user: { app_metadata?: Record<string, unknown> } }): Promise<boolean> {
  if (session.user.app_metadata?.email_2fa !== true) return false;
  const claims = readTokenClaims(session.access_token);
  if (!sessionMethods(claims).includes("password")) return false;
  const sid = String(claims?.session_id || "");
  if (sid && emailStepCheckedSession === sid) return false;
  try {
    const res = await checkEmailSecondStep();
    if (!res.required) emailStepCheckedSession = sid;
    return res.required;
  } catch {
    return false;
  }
}

async function hasValidTrustedDevice(uid: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (trustedDeviceVerified === uid) return true;
  const token = window.localStorage.getItem(TRUSTED_DEVICE_KEY(uid));
  if (!token) return false;
  try {
    const res = await verifyTrustedDevice({ data: { token } });
    if (res?.valid) {
      trustedDeviceVerified = uid;
      return true;
    }
    window.localStorage.removeItem(TRUSTED_DEVICE_KEY(uid));
  } catch {
    // If the check fails, fall back to the normal MFA prompt instead of crashing.
  }
  return false;
}

function useLoginAlert() {
  const record = useServerFn(recordLogin);
  useEffect(() => {
    const key = "jenvu_login_recorded";
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    void (async () => {
      try {
        const { getDeviceFingerprint } = await import("@/lib/device-fingerprint");
        await record({ data: { fingerprint: await getDeviceFingerprint() } });
      } catch { /* never block the dashboard */ }
    })();
  }, [record]);
}

function AuthenticatedLayout() {
  useLoginAlert();
  useAutoCloseTrades();
  // No pop-up notifications on dashboard pages: they stay in the bell list (Terminal keeps its own news alerts).
  return <Outlet />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // Fast path: session is stored in localStorage and reads synchronously —
    // no network round-trip. This eliminates the inter-page blink.
    const { data: sessionData } = await supabase.auth.getSession();
    let session = sessionData.session;
    if (!session?.user && (await restoreSharedSession())) {
      session = (await supabase.auth.getSession()).data.session;
    }
    if (!session?.user) {
      if (typeof window !== "undefined") {
        const destination = authSignInUrl(location.href);
        if (destination.startsWith("https://")) {
          window.location.replace(destination);
          return;
        }
      }
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
    const user = session.user;

    // Approval is checked before the cached MFA fast path: direct visits cannot skip it.
    if (isSocialLogin(user, sessionMethods(readTokenClaims(session.access_token)))) {
      let failure: "email_mismatch" | "unavailable" | null = null;
      try {
        const approval = await checkSocialLoginAccess();
        if (!approval.ok) failure = approval.error === SOCIAL_EMAIL_MISMATCH ? "email_mismatch" : "unavailable";
      } catch {
        failure = "unavailable";
      }
      if (failure) {
        verifiedUserId = null;
        await endAuthSession();
        throw redirect({ to: "/auth", search: { redirect: location.href, socialError: failure } });
      }
    }

    // Already verified this user id in this tab — skip email/MFA re-checks.
    if (verifiedUserId === user.id) return;

    const confirmedAt =
      (user as { email_confirmed_at?: string | null; confirmed_at?: string | null })
        .email_confirmed_at ??
      (user as { confirmed_at?: string | null }).confirmed_at;
    if (!confirmedAt) {
      if (typeof window !== "undefined") {
        await supabase.auth.signOut();
        window.location.replace(authSignInUrl("/dashboard"));
        return;
      }
      throw redirect({ to: "/auth", search: { verify: "1" } as never });
    }

    if (await owesEmailCode(session)) {
      // Shared sign-out clears this tab and the .jenvu.com copy, then opens sign-in.
      await signOutAndRedirect(location.href);
      return;
    }

    // getAuthenticatorAssuranceLevel decodes the current JWT — synchronous, no network.
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.currentLevel === "aal1" && aal.nextLevel === "aal2") {
      if (await hasValidTrustedDevice(user.id)) {
        verifiedUserId = user.id;
        return;
      }
      throw redirect({ to: "/auth", search: { mfa: "1", redirect: location.href } as never });
    }

    verifiedUserId = user.id;

    // Access model: public signup is open; the Terminal is open to every
    // signed-in account (terminal-access.server.ts).
    // Approved founding applicants sign in BEFORE their plan is activated
    // (plan activation happens when the admin marks the account "active" /
    // funded). Blocking the dashboard on user_subscriptions.status = "active"
    // strands approved users on /pricing with no way in. Let any signed-in
    // + email-confirmed + MFA-verified user reach the dashboard; plan-gated
    // features (alerts, scans) enforce their own paid-plan checks.
    if (planCheckedUserId !== user.id) {
      planCheckedUserId = user.id;
    }
  },
  component: AuthenticatedLayout,
});
