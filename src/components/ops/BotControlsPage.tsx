import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OpsPage, ops } from "./OpsPage";
import { getBotControls, saveBotControls, saveBotLicenseControl, saveCopierSettings } from "@/lib/bot-controls.functions";
import { copierSettingsSchema, type CopierSettings } from "@/lib/copier-settings";
import { botSettingsSchema, type BotSettings } from "@/lib/bot-controls";

export function BotControlsPage() {
  const read = useServerFn(getBotControls);
  const save = useServerFn(saveBotControls);
  const saveReceiver=useServerFn(saveCopierSettings);
  const [receiver,setReceiver]=useState<CopierSettings|null>(null);
  const saveLicense = useServerFn(saveBotLicenseControl);
  const client = useQueryClient();
  
  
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
    if (query.data) { setReceiver(query.data.copier); }
  }, [query.data]);
  const refresh = () => client.invalidateQueries({ queryKey: ["ops-bot-controls"] });
  const mutation = useMutation({
    mutationFn: (settings: BotSettings) => save({ data: { ...access, settings, expected_updated_at: query.data?.updated_at ?? "" } }),
    onSuccess: async () => { toast.success("Bot settings saved. Compatible bots read them on their next heartbeat."); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const individual = useMutation({
    mutationFn: (data: { license_id: string; admin_halt: boolean; close_positions: boolean }) => saveLicense({ data: { ...access, ...data } }),
    onSuccess: async () => { toast.success("License control saved."); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const receiverMutation=useMutation({mutationFn:(settings:CopierSettings)=>saveReceiver({data:{...access,settings,expected_updated_at:query.data?.copier_updated_at??''}}),onSuccess:async()=>{toast.success('Receiver settings saved. Open trades retain their original risk.');await refresh();},onError:(e:Error)=>toast.error(e.message)});
  const busy = receiverMutation.isPending || mutation.isPending || individual.isPending || query.isFetching;
  const submit = (settings: BotSettings) => {
    const parsed = botSettingsSchema.safeParse(settings);
    if (!parsed.success) { toast.error("Keep every setting within its displayed safety range."); return; }
    mutation.mutate(parsed.data);
  };
  const global = (close: boolean, halt: boolean) => {
    if (!query.data || !confirm(close ? "Close all EA-owned positions and stop new entries? Broker execution may fail; bots retry. Manual trades are untouched." : halt ? "Pause new entries on all compatible bots? Existing trades keep local protection." : "Resume compatible bots? All license, market, news and daily limits still apply.")) return;
    submit({ ...query.data.settings, admin_halt: halt, close_positions: close });
  };
  return <OpsPage title="JX Bot Controls" description="JX V4.09 online controls · updated receiver checks every second"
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
    {receiver && <form className="rounded-xl border border-border bg-card p-5 space-y-4" onSubmit={e=>{e.preventDefault();const parsed=copierSettingsSchema.safeParse(receiver);if(parsed.success)receiverMutation.mutate(parsed.data);else toast.error('Check the displayed setting limits.');}}>
      <h2 className="text-lg font-medium">JX receiver · Online settings</h2>
      <p className="text-sm text-muted-foreground">Only the updated protocol-2 receiver reads these settings. No user lot override. Changes affect new trades; running trades keep their original risk and local RR ladder. New software capabilities still require a compiled update.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{([
       ['balance_unit','Balance unit ($)',100,1e9,.01],['lot_per_unit','Lots per balance unit',.001,100,.001],['risk_per_unit','Risk per balance unit ($)',1,1e6,.01],['entry_checks','Entry confirmations',2,5,1],['exit_checks','Exit confirmations',2,5,1],['entry_window_seconds','Fresh entry window (seconds)',10,300,1],['eve_start_minute','Evening pause start (PKT minute)',0,1439,1],['eve_end_minute','Evening pause end (PKT minute)',0,1439,1],
      ] as const).map(([key,label,min,max,step])=><label key={key} className="grid gap-1 text-sm">{label}<input required type="number" min={min} max={max} step={step} value={receiver[key]} disabled={busy} className="rounded-md border border-border bg-background px-3 py-2" onChange={e=>setReceiver({...receiver,[key]:Number(e.target.value)})}/></label>)}</div>
      <label className="flex items-center gap-2"><input type="checkbox" checked={receiver.eve_pause} disabled={busy} onChange={e=>setReceiver({...receiver,eve_pause:e.target.checked})}/>Friday and verified Gold holiday-eve pause</label>
      <p className="text-xs text-muted-foreground">1260 = 21:00 PKT; 180 = 03:00 PKT. Existing Gold daily/news/weekly-open entry pauses still apply. A nominal risk cap excludes gaps, slippage and fees.</p>
      <button type="submit" className={ops.btnPrimary} disabled={busy}>Save receiver settings</button>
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