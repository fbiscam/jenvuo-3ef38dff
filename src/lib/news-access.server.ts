import { hasProductAccess } from "./account-access";
import { newsPairsForPlan } from "./news-entitlements";
export async function readNewsPairs(context: { supabase: any; userId: string }) {
  const client = context.supabase;
  const { readAccountAccess } = await import("./account-access.server");
  if (!hasProductAccess(await readAccountAccess(client, context.userId))) return [];
  const { data: auth } = await client.auth.getUser();
  const { checkPlanAccess } = await import("./terminal-access.server");
  const access = await checkPlanAccess(client, context.userId, auth?.user?.email);
  const { data: sub, error } = await client.from("user_subscriptions").select("plan_id").eq("user_id", context.userId).maybeSingle();
  if (error) throw new Error("News access is unavailable.");
  return newsPairsForPlan(sub?.plan_id, access.allowed, access.reason === "admin");
}
