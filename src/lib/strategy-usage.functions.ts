import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { evaluateStrategyAccess, type StrategyAccess } from "@/lib/strategy-access";


/**
 * Whether the chart strategies (Fresh sweep, Swing price action, Zone + FVG) are on, and
 * how much of today's plan time is left. Reading never adds time.
 */
export const getStrategyAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StrategyAccess> => (await import("./terminal-quota.server")).readTerminalAccess(context as any, false));

/**
 * Called about once a minute while the Terminal is open, visible and a paid indicator is
 * on: the server adds the real time since the last call (capped) and returns the answer.
 */
export const tickStrategyUsage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StrategyAccess> => (await import("./terminal-quota.server")).readTerminalAccess(context as any, true));
