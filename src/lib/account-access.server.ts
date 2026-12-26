import type { SupabaseClient } from "@supabase/supabase-js";
import { accountAccessFor, type AccountAccess } from "./account-access";

/** Caller-owned subscription; errors never become permission to use products. */
export async function readAccountAccess(client: SupabaseClient<any>, userId: string): Promise<AccountAccess> {
  const { data: isAdmin, error: roleError } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (roleError) throw new Error("Account access could not be checked. Please try again.");
  if (isAdmin === true) return { expired: false, endsAt: null, planActive: false, isAdmin: true };
  const { data, error } = await client.from("user_subscriptions")
    .select("plan_id,status,is_trial,current_period_end,trial_ends_at,lapsed_plan_id,lapsed_at")
    .eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Subscription access could not be checked. Please try again.");
  const access = accountAccessFor(data);
  if (access.expired && !access.endsAt) return { ...access, endsAt: data?.lapsed_at ?? data?.current_period_end ?? null };
  return access;
}