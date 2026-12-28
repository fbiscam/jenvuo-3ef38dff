import JenvuMark from "@/components/JenvuMark";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { opsStatus, opsUnlock } from "@/lib/ops-gate.functions";

export const Route = createFileRoute("/ops-x9k2-7m4n/")({
  head: () => ({
    meta: [
      { title: "Jenvu Ops Console" },
      { name: "description", content: "Jenvu Ops Console: restricted operations and account management." },
      { property: "og:title", content: "Jenvu Ops Console" },
      { property: "og:description", content: "Jenvu Ops Console: restricted operations and account management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: OpsLogin,
});

function OpsLogin() {
  const router = useRouter();
  const unlock = useServerFn(opsUnlock);
  const status = useServerFn(opsStatus);
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    const token = window.sessionStorage.getItem("jenvu_ops_token") ?? undefined;
    status({ data: { token } })
      .then((s) => {
        if (alive && s.unlocked) router.navigate({ to: "/ops-x9k2-7m4n/hub", replace: true });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [router, status]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await unlock({ data: { id: id.trim(), password } });
      if (res.ok) {
        window.sessionStorage.setItem("jenvu_ops_token", res.token);
        await router.navigate({ to: "/ops-x9k2-7m4n/hub" });
      } else {
        setErr("Invalid credentials");
      }
    } catch {
      setErr("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ops-console min-h-dvh w-full bg-background font-sans text-foreground antialiased">
      <main className="ops-shell-zoom mx-auto flex min-h-dvh max-w-md items-center justify-center px-5 py-16 sm:px-6">
        <form onSubmit={onSubmit} className="ops-card w-full rounded-3xl p-7 sm:p-9">
          <div className="flex items-center gap-2.5">
            <JenvuMark className="h-7 w-7 text-foreground" />
            <span className="text-[21px] font-medium leading-none tracking-tight text-foreground">Jenvu</span>
            <span className="ops-chip ml-auto rounded-full px-3 py-1 text-[12px] font-medium text-muted-foreground">Ops Console</span>
          </div>
          <h1 className="mt-8 text-[28px] font-normal leading-tight tracking-tight text-foreground">Sign in to continue</h1>
          <p className="mt-2 text-[14px] text-muted-foreground">Internal tools for the Jenvu operations team.</p>
          <div className="mt-7 space-y-5">
            <div>
              <label htmlFor="ops-id" className="text-[13px] font-medium text-foreground">ID</label>
              <input id="ops-id" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" spellCheck={false} className={`mt-1.5 ${inputCls}`} placeholder="Operator ID" />
            </div>
            <div>
              <label htmlFor="ops-pw" className="text-[13px] font-medium text-foreground">Password</label>
              <input id="ops-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={`mt-1.5 ${inputCls}`} placeholder="••••••••" />
            </div>
            {err && <div className="rounded-2xl bg-gc-red-soft px-4 py-3 text-[13px] text-gc-red">{err}</div>}
            <button type="submit" disabled={loading} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 text-[14px] font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? "Verifying…" : "Enter console"}
            </button>
          </div>
          <p className="mt-7 text-center text-[12px] text-muted-foreground">Authorized personnel only · all access is logged</p>
        </form>
      </main>
    </div>
  );
}

const inputCls = "ops-input h-11 w-full rounded-2xl px-3.5 text-[14px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-foreground";
