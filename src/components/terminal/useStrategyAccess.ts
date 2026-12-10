import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getStrategyAccess, tickStrategyUsage } from "@/lib/strategy-usage.functions";
import { cachedAccessAllowed, type StrategyAccessReason } from "@/lib/strategy-access";
import type { StrategyTier } from "@/lib/free-plan";
export type StrategyAccessState = { loading: boolean; allowed: boolean; reason: StrategyAccessReason | null; tier: StrategyTier | null; secondsLeft: number | null };
const KEY = ["terminal-daily-access"];
/** All Terminal controls observe one cached server allowance; only the chart meters visible use. */
export function useStrategyAccess(inUse: boolean, enabled = true): StrategyAccessState {
  const read = useServerFn(getStrategyAccess);
  const tick = useServerFn(tickStrategyUsage);
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: () => read(), enabled, staleTime: 15_000, refetchInterval: 30_000, retry: 1 });
  const limited = query.data?.allowed && query.data.secondsLeft !== null;
  useEffect(() => {
    if (!enabled || !inUse || !limited) return;
    let cancelled = false;
    const send = () => {
      if (document.visibilityState !== "visible") return;
      tick().then(r => { if (!cancelled) client.setQueryData(KEY, r); }).catch(() => { if (!cancelled) void client.invalidateQueries({ queryKey: KEY }); });
    };
    send();
    const timer = window.setInterval(send, 15_000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [enabled, inUse, limited, tick, client]);
  return { loading: query.isPending, allowed: cachedAccessAllowed(query.data), reason: query.data?.reason ?? null, tier: query.data?.tier ?? null, secondsLeft: query.data?.secondsLeft ?? null };
}
