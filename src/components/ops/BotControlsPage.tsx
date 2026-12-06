import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OpsPage, ops } from "./OpsPage";
import { getBotControls, saveBotControls, saveBotLicenseControl } from "@/lib/bot-controls.functions";
import { botSettingsSchema, type BotSettings } from "@/lib/bot-controls";

const FIELDS: { key: keyof BotSettings; label: string; min: number; max: number }[] = [
  { key: "pro_target_pct", label: "Pro daily target (%)", min: 0.1, max: 2 },
  { key: "elite_target_pct", label: "Elite daily target (%)", min: 0.1, max: 2 },
  { key: "ultra_target_pct", label: "Ultra/Premium/VIP daily target (%)", min: 0.1, max: 2 },
  { key: "eur_risk_pct", label: "EURUSD risk (%)", min: 0.1, max: 1.5 },
  { key: "loss_guard_pct", label: "Daily loss breaker (%)", min: 0.1, max: 4.5 },
  { key: "gold_max_sl", label: "Gold maximum SL distance ($ price)", min: 2.5, max: 6.5 },
  { key: "btc_max_sl", label: "BTC maximum SL distance ($ price)", min: 150, max: 350 },
  { key: "eur_max_sl_pips", label: "EURUSD maximum SL (pips)", min: 8, max: 18 },
];

export function BotControlsPage() {
  const read = useServerFn(getBotControls);
  const save = useServerFn(saveBotControls);
  const saveLicense = useServerFn(saveBotLicenseControl);
  const client = useQueryClient();
  const [draft, setDraft] = useState<BotSettings | null>(null);
  const [revision, setRevision] = useState("");
  const [token, setToken] = useState<string>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setToken(window.sessionStorage.getItem("jenvu_ops_token") ?? undefined);
    setReady(true);
  }, []);
  const access = token ? { token } : {};
  const query = useQuery({ queryKey: ["ops-bot-controls"], enabled: ready,
    queryFn: () => read({ data: access }), retry: false });
  useEffect(() => {
    if (query.data) { setDraft(query.data.settings); setRevision(query.data.updated_at); }
  }, [query.data]);
  const refresh = () => client.invalidateQueries({ queryKey: ["ops-bot-controls"] });
  const mutation = useMutation({
    mutationFn: (settings: BotSettings) => save({ data: { ...access, settings, expected_updated_at: revision } }),
    onSuccess: async () => { toast.success("Bot settings saved. Compatible bots read them on their next heartbeat."); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const individual = useMutation({
    mutationFn: (data: { license_id: string; admin_halt: boolean; close_positions: boolean }) => saveLicense({ data: { ...access, ...data } }),
    onSuccess: async () => { toast.success("License control saved."); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const busy = mutation.isPending || individual.isPending || query.isFetching;
  const submit = (settings: BotSettings) => {
    const parsed = botSettingsSchema.safeParse(settings);
    if (!parsed.success) { toast.error("Keep every setting within its displayed safety range."); return; }
    mutation.mutate(parsed.data);
  };
  const global = (close: boolean, halt: boolean) => {
    if (!query.data || !confirm(close ? "Close all EA-owned positions and stop new entries? Broker execution may fail; bots retry. Manual trades are untouched." : halt ? "Pause new entries on all compatible bots? Existing trades keep local protection." : "Resume compatible bots? All license, market, news and daily limits still apply.")) return;
    submit({ ...query.data.settings, admin_halt: halt, close_positions: close });
  };
  return <OpsPage title="JX Bot Controls" description="v8.08+ settings · heartbeat about once a minute · no Telegram"
    actions={<button className={ops.btn} disabled={busy} onClick={() => void refresh()}>Refresh</button>}>
    <section className="rounded-xl border border-border bg-card p-5 space-y-3">
      <h2 className="text-lg font-medium">Emergency controls</h2>
      <p className="text-muted-foreground">Pause stops new entries, not running trades. Close requests retry only EA-owned positions. Offline bots cannot receive new commands; their local stops and protection remain active.</p>
      <p>{query.isPending ? "Loading controls…" : query.error ? query.error.message : query.data?.settings.close_positions ? "CLOSE REQUEST ACTIVE" : query.data?.settings.admin_halt ? "NEW ENTRIES PAUSED" : "NEW ENTRIES ENABLED (subject to safety checks)"}</p>
      <div className="flex flex-wrap gap-2">
        <button className={ops.btnPrimary} disabled={busy || !query.data} onClick={() => global(false, true)}>Pause all bots</button>
        <button className={ops.btn} disabled={busy || !query.data} onClick={() => global(true, true)}>Close owned trades &amp; pause</button>
        <button className={ops.btn} disabled={busy || !query.data} onClick={() => global(false, false)}>Resume all bots</button>
      </div>
    </section>
    {draft && <form className="rounded-xl border border-border bg-card p-5 space-y-4" onSubmit={e => { e.preventDefault(); submit(draft); }}>
      <h2 className="text-lg font-medium">Targets, risk &amp; shields</h2>
      <p className="text-muted-foreground">Targets use day-start balance; Free keeps its dollar target. SL distances are not guaranteed cash-loss caps. Missing/stale server or news data blocks new entries. Existing stops are never loosened.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{FIELDS.map(f => <label key={f.key} className="grid gap-1 text-sm">{f.label}
        <input type="number" required min={f.min} max={f.max} step="0.1" value={Number(draft[f.key])} disabled={busy}
          className="rounded-md border border-border bg-background px-3 py-2" onChange={e => setDraft({ ...draft, [f.key]: Number(e.target.value) })} />
        <span className="text-xs text-muted-foreground">Allowed: {f.min}–{f.max}</span>
      </label>)}</div>
      <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.btc_weekends} disabled={busy} onChange={e => setDraft({ ...draft, btc_weekends: e.target.checked })} />BTC weekend entries (broker sessions still apply)</label>
      <label className="flex gap-2 items-center"><input type="checkbox" checked={draft.news_shield} disabled={busy} onChange={e => setDraft({ ...draft, news_shield: e.target.checked })} />High-impact news shield (45 minutes before / 30 after)</label>
      <button type="submit" className={ops.btnPrimary} disabled={busy}>Save settings</button>
      <p className="text-xs text-muted-foreground">Saved: {revision}. Refreshed settings replace unsaved edits.</p>
    </form>}
    <section className="rounded-xl border border-border bg-card p-5 space-y-3">
      <h2 className="text-lg font-medium">Individual IP / account controls</h2>
      <p className="text-muted-foreground">Latest 200 active licenses. A global pause overrides individual resume. Previously received close commands finish retrying even after resume.</p>
      {query.data?.licenses.length === 0 && <p>No active licenses.</p>}
      {query.data?.licenses.map(l => <div key={l.id} className="grid gap-3 border-t border-border py-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0 break-words"><p>{l.mt5_account || "IP not registered"} · {l.plan_id}</p><p className="text-xs text-muted-foreground">{l.close_positions ? "Close requested" : l.admin_halt ? "Paused" : "Enabled"}</p></div>
        <div className="flex flex-wrap gap-2">{(["Pause", "Close & pause", "Resume"] as const).map(action => <button key={action} disabled={busy} className={ops.btn} onClick={() => {
          if (!confirm(`${action} this license (${l.mt5_account || l.id})? Only EA-owned trades are affected.`)) return;
          individual.mutate({ license_id: l.id, admin_halt: action !== "Resume", close_positions: action === "Close & pause" });
        }}>{action}</button>)}</div>
      </div>)}
    </section>
  </OpsPage>;
}