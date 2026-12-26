import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getAccountAccess } from "@/lib/account-access.functions";
import { hasProductAccess, isExpiryOpenPath, PLAN_EXPIRED_MESSAGE, PLAN_REQUIRED_MESSAGE } from "@/lib/account-access";

export default function SubscriptionAccessBoundary({ userId, pathname, children }: { userId: string; pathname: string; children: ReactNode }) {
  const read = useServerFn(getAccountAccess);
  const access = useQuery({ queryKey: ["account-access", userId], queryFn: () => read(), enabled: !!userId,
    staleTime: 15_000, refetchInterval: 30_000, refetchOnWindowFocus: true, retry: 1 });
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!access.data?.endsAt) return;
    const ms = Date.parse(access.data.endsAt) - Date.now();
    if (ms <= 0) return;
    const timer = window.setTimeout(() => { setNow(Date.now()); void access.refetch(); }, Math.min(ms, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [access.data?.endsAt, now]);
  if (isExpiryOpenPath(pathname)) return children;
  const expired = access.data?.expired || (!!access.data?.endsAt && Date.parse(access.data.endsAt) <= now);
  if (expired || (access.data && !hasProductAccess(access.data))) return <section className="m-auto max-w-lg p-6 text-center" aria-label={expired ? "Plan expired" : "Plan required"}><button type="button" className="assistant-pill mb-4" onClick={() => window.dispatchEvent(new Event("jenvu:open-mobile-nav"))}>Open sidebar</button><h1 className="text-2xl font-normal">{expired ? "Your plan has ended" : "Choose an active plan"}</h1><p className="my-4">{expired ? PLAN_EXPIRED_MESSAGE : PLAN_REQUIRED_MESSAGE}</p><Link className="assistant-pill primary" to="/dashboard/billing">Manage subscription</Link></section>;
  if (!access.data) return <section className="m-auto p-6" role="status">{access.isError ? <><p>Subscription access could not be checked.</p><button className="assistant-pill" onClick={() => void access.refetch()}>Try again</button></> : "Checking subscription…"}</section>;
  return children;
}