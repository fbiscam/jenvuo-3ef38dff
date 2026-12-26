import { hasProductAccess } from "./account-access";
import { evaluateStrategyAccess, type StrategyAccess } from "./strategy-access";

export async function readTerminalAccess(context: { supabase: unknown; userId: string; claims?: unknown }, add: boolean): Promise<StrategyAccess> {
  const client = context.supabase as any;
  const { readAccountAccess } = await import("./account-access.server");
  if (!hasProductAccess(await readAccountAccess(client, context.userId))) return { allowed: false, reason: "time_used", tier: "free", secondsLeft: 0 };
  // Only a confirmed mailbox may match a Founding application by email.
  const { data: authUser } = await client.auth.getUser();
  const u = authUser?.user;
  const { verifiedEmailFor } = await import("@/lib/verified-email");
  const email = verifiedEmailFor(u, context.userId);
  const { checkPlanAccess } = await import("@/lib/terminal-access.server");
  await client.rpc("expire_my_pro_trial");
  const [terminal, { data: sub }] = await Promise.all([
    checkPlanAccess(client, context.userId, email),
    client.from("user_subscriptions").select("plan_id").eq("user_id", context.userId).maybeSingle(),
  ]);
  const planId = (sub?.plan_id as string | null) ?? null;
  // Plans without a daily limit never write usage.
  const probe = evaluateStrategyAccess(terminal, planId, 0);
  if (probe.secondsLeft === null) return probe;
  const { data: used, error } = await client.rpc("tick_terminal_strategy_usage", { _add: add });
  if (error) throw new Error("Terminal allowance is unavailable. Please try again.");
  return evaluateStrategyAccess(terminal, planId, Number(used ?? 0));
}

