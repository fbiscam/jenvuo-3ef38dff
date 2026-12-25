import { supabase } from "@/integrations/supabase/client";
import { checkEmailSecondStep } from "@/lib/two-factor.functions";
import { readTokenClaims, sessionMethods } from "@/lib/two-factor";

type SessionLike = { access_token: string; user: { app_metadata?: Record<string, unknown> } };

/** Sessions already answered by the server in this tab (routing only; servers re-check). */
const settled = new Map<string, "verified" | "clear">();

/**
 * Email second step of a password session: "off" when it does not apply,
 * "verified" when this session passed the emailed code, "owed" when it skipped it.
 */
export async function emailStepState(session: SessionLike): Promise<"off" | "verified" | "owed"> {
  if (session.user.app_metadata?.["email_2fa"] !== true) return "off";
  const claims = readTokenClaims(session.access_token);
  if (!sessionMethods(claims).includes("password")) return "off";
  const sid = String(claims?.["session_id"] || "");
  const known = sid ? settled.get(sid) : undefined;
  if (known) return known === "verified" ? "verified" : "off";
  try {
    const res = await checkEmailSecondStep();
    if (res.verified) { if (sid) settled.set(sid, "verified"); return "verified"; }
    if (!res.required) { if (sid) settled.set(sid, "clear"); return "off"; }
    return "owed";
  } catch {
    return "off";
  }
}

/**
 * True while the authenticator app code is still owed. A password sign-in that
 * passed the email code has finished its second step (members with both methods
 * on choose one), so it is not asked for the app code as well.
 */
export async function authenticatorStepPending(): Promise<boolean> {
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal || aal.currentLevel !== "aal1" || aal.nextLevel !== "aal2") return false;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  return (await emailStepState(data.session)) !== "verified";
}
