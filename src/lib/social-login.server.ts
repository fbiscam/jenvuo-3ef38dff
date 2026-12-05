import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { exactLike } from "./verified-email";
import { approvedSocialEmailMatches, SOCIAL_EMAIL_MISMATCH } from "./social-login";

/** Authenticated mailbox matching needs privileged access to unlinked applications, never public lookup. */
export async function checkApprovedSocialLogin(client: SupabaseClient<Database>, userId: string) {
  const refused = { ok: false as const, isNew: false, error: SOCIAL_EMAIL_MISMATCH };
  const unavailable = { ok: false as const, isNew: false, error: "Could not verify your approved email. Please try again." };
  const { data: auth, error: authError } = await client.auth.getUser();
  const user = auth.user;
  if (authError || !user || user.id !== userId) return unavailable;
  const { data: isAdmin, error: roleError } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (roleError) return unavailable;
  if (isAdmin === true) return { ok: true as const, isNew: false };
  if (!user.email_confirmed_at || !user.email) return refused;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const fields = "email,status,user_id";
  const linked = await supabaseAdmin.from("founding_applications").select(fields)
    .eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (linked.error) return unavailable;
  let application = linked.data;
  if (!application) {
    const byEmail = await supabaseAdmin.from("founding_applications").select(fields)
      .ilike("email", exactLike(user.email.trim().toLowerCase()))
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (byEmail.error) return unavailable;
    application = byEmail.data;
  }
  return approvedSocialEmailMatches(user, application) ? { ok: true as const, isNew: false } : refused;
}