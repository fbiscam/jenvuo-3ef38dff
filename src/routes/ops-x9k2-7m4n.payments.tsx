import { z } from "zod";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  opsListPayments,
  opsPaymentOverview,
  opsDecidePayment,
  opsListPromos,
  opsSavePromo,
  opsTogglePromo,
  opsGetPaymentConfig,
  opsSetPaymentConfig,
} from "@/lib/ops-payments.functions";
import { networkMeta } from "@/lib/payments/shared";
import { RefreshCw, Wallet } from "lucide-react";
import { OpsCount, OpsPage, OpsStats, OpsTab, ops } from "@/components/ops/OpsPage";
import { opsPendingCounts } from "@/lib/ops-counts.functions";

export const Route = createFileRoute("/ops-x9k2-7m4n/payments")({
  validateSearch: z.object({ status:z.string().default("review").catch("review"),tab:z.string().default("orders").catch("orders"),page:z.number().default(1).catch(1),accountStatus:z.string().default("all").catch("all") }),
  head: () => ({
    meta: [
      { title: "Jenvu Ops Console · Payments" },
      { name: "description", content: "Jenvu Ops Console \u00b7 Payments: restricted operations and account management." },
      { property: "og:title", content: "Jenvu Ops Console \u00b7 Payments" },
      { property: "og:description", content: "Jenvu Ops Console \u00b7 Payments: restricted operations and account management." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: OpsPayments,
});


function opsToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const fromUrl = new URLSearchParams(window.location.search).get("t");
  if (fromUrl) {
    try { window.sessionStorage.setItem("jenvu_ops_token", fromUrl); } catch { /* ignore */ }
    return fromUrl;
  }
  try { return window.sessionStorage.getItem("jenvu_ops_token") ?? undefined; } catch { return undefined; }
}

type Row = Record<string, any>;

const FILTERS = [
  { id: "review", label: "Needs review" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
  { id: "expired", label: "Expired" },
  { id: "all", label: "All" },
];

const emptyPromo = {
  code: "",
  type: "free" as "free",
  value: "5",
  minTopup: "0",
  maxBonus: "",
  usageLimit: "",
  perUserLimit: "1",
  expiresAt: "",
  note: "",
};

function OpsPayments() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const page = Math.max(1,Math.floor(search.page));
  const overviewFn = useServerFn(opsPaymentOverview);
  const listFn = useServerFn(opsListPayments);
  const decideFn = useServerFn(opsDecidePayment);
  const promosFn = useServerFn(opsListPromos);
  const savePromoFn = useServerFn(opsSavePromo);
  const togglePromoFn = useServerFn(opsTogglePromo);
  const getCfg = useServerFn(opsGetPaymentConfig);
  const setCfg = useServerFn(opsSetPaymentConfig);

  const tab = ["orders","accounts","promos","config"].includes(search.tab) ? search.tab : "orders";
  const filter = FILTERS.some(f=>f.id===search.status) ? search.status : "review";
  const setTab = (tab:string) => { setQueryText(""); void navigate({search:prev=>({...prev,tab,page:1}),replace:true}); };
  const setFilter = (status:string) => void navigate({search:prev=>({...prev,status,page:1}),replace:true});
  // Searched names and emails stay in memory only, never in the page address.
  const [query,setQueryText]=useState("");
  const setQuery = (q:string) => { setQueryText(q); if(page!==1) void navigate({search:prev=>({...prev,page:1}),replace:true}); };
  const [accountRows,setAccountRows]=useState<Row[]>([]);
  const [total,setTotal]=useState(0);
  const [accountTotal,setAccountTotal]=useState(0);
  const [totals,setTotals]=useState<Record<string,number>>({});
  const [decision,setDecision]=useState<{row:Row;action:"approve"|"reject"}|null>(null);
  const [rejectReason,setRejectReason]=useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [promos, setPromos] = useState<Row[] | null>(null);
  const [cfg, setCfgState] = useState<{ trc20: string; bep20: string; erc20: string }>({ trc20: "", bep20: "", erc20: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [summaryError,setSummaryError]=useState<string|null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyPromo });
  const countsFn = useServerFn(opsPendingCounts);
  const [reviewCount, setReviewCount] = useState(0);


  const loadSequence = useRef(0);
  const load = useCallback(async () => {
    const sequence=++loadSequence.current;
    try {
      const token = opsToken();
      const [o, p, c, overview] = await Promise.all([
        listFn({ data: { token, status: filter, q:tab==="orders"?query:"",page:tab==="orders"?page:1 } }),
        promosFn({ data: { token } }),
        getCfg({ data: { token } }),
        overviewFn({data:{token,filter:search.accountStatus,q:tab==="accounts"?query:"",page:tab==="accounts"?page:1}}).catch(()=>null),
      ]);
      if(sequence!==loadSequence.current)return;
      setRows(o.rows);setTotal(o.total);if(overview){setAccountRows(overview.rows);setAccountTotal(overview.total);setTotals(overview.totals);setSummaryError(null);}else{setTotals({});setAccountRows([]);setSummaryError("Account totals could not be loaded. Payment review is still available; refresh to retry.");}
      setPromos(p);
      countsFn({ data: { token } }).then((c) => setReviewCount(c.payments)).catch(() => {});
      setCfgState(c as any);
      setError(null);
    } catch (e: any) {
      if(sequence!==loadSequence.current)return;
      setError(String(e?.message ?? "Could not load payments."));
    }
  }, [filter, listFn, promosFn, getCfg, countsFn, overviewFn, query, page, tab, search.accountStatus]);

  useEffect(() => { void load(); }, [load]);

  async function decide(id: string, action: "approve" | "reject") {
    const reason = rejectReason.trim();
    if(action==="reject"&&!reason)return;
    setBusy(id);
    try {
      await decideFn({ data: { orderId: id, action, reason, txHash:String(decision?.row.tx_hash ?? ""), token: opsToken() } });
      toast.success(action === "approve" ? "Approved and credited." : "Rejected.");
      setDecision(null);setRejectReason("");
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Action failed.");
    } finally {
      setBusy(null);
    }
  }

  async function savePromo() {
    setBusy("promo");
    try {
      await savePromoFn({
        data: {
          code: form.code,
          type: form.type,
          value: Number(form.value),
          minTopup: Number(form.minTopup || 0),
          maxBonus: form.maxBonus === "" ? null : Number(form.maxBonus),
          usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
          perUserLimit: Number(form.perUserLimit || 1),
          expiresAt: form.expiresAt || null,
          active: true,
          note: form.note,
          token: opsToken(),
        },
      });
      toast.success("Promo code saved.");
      setForm({ ...emptyPromo });
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Could not save the code.");
    } finally {
      setBusy(null);
    }
  }

  async function saveCfg() {
    setBusy("cfg");
    try {
      await setCfg({ data: { ...cfg, token: opsToken() } });
      toast.success("Deposit addresses saved.");
    } catch (e: any) {
      toast.error(e?.message ?? "Could not save addresses.");
    } finally {
      setBusy(null);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied.");
    } catch {
      toast.error("Copy failed.");
    }
  }

  const visible = rows ?? [];

  const input = ops.input;


  return (
    <OpsPage
      standalone
      title="Payments & accounts"
      description="Team-reviewed payments, customer plan status and payment history"
      icon={<Wallet />}
      actions={
        <button onClick={() => void load()} className={ops.btn}>
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      }
      tabs={(["orders", "accounts", "promos", "config"] as const).map((t) => (
        <OpsTab key={t} active={tab === t} onClick={() => setTab(t)} count={t === "orders" ? reviewCount : undefined}>
          <span className="capitalize">{t === "config" ? "Deposit addresses" : t}</span>
        </OpsTab>
      ))}
    >
        {summaryError && <p role="alert" className="text-sm text-muted-foreground">{summaryError}</p>}
        {error && <div className="mx-4 mt-4 rounded-xl bg-gc-red-soft px-4 py-3 text-sm text-gc-red sm:mx-6">{error}</div>}

        {tab === "orders" && (
          <>
            {!summaryError && <OpsStats items={[
              {label:"Approved revenue · all time",value:`$${Number(totals.approved_revenue??0).toFixed(2)}`},
              {label:"Customers who paid",value:totals.paid_accounts??0},
              {label:"Awaiting payment / review",value:totals.pending_accounts??0},
              {label:"Never paid",value:totals.unpaid_accounts??0},
            ]}/>}
            <p className="text-sm text-muted-foreground">Totals cover every account, not only this page. Pending orders, trials and gifts are not revenue. All payments need team approval.</p>
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3 sm:px-6">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`inline-flex h-8 items-center rounded-full px-3 text-[13px] transition ${ filter === f.id ? "bg-foreground text-background" : "border border-border text-muted-foreground hover:bg-muted" }`}
                >
                  {f.label}
                  {f.id === "review" && reviewCount > 0 && <OpsCount value={reviewCount} className="ml-1.5" />}
                </button>
              ))}
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search payments" placeholder="Search email, TX ID, promo…"
                className={`${ops.input} ml-auto sm:w-80`}
              />
            </div>

            <div className="space-y-3 px-4 py-5 sm:px-6">
              {visible.map((r) => {
                const net = networkMeta(String(r.network));
                const status = String(r.status ?? "");
                const pill =
                  status === "approved"
                    ? "bg-gc-green-soft text-gc-success"
                    : status === "rejected"
                      ? "bg-gc-red-soft text-gc-red"
                      : status === "expired"
                        ? "bg-gc-panel text-gc-ink-muted"
                        : "bg-gc-yellow-soft text-gc-amber";
                return (
                  <div key={r.id} className="ops-card p-5 sm:p-6">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${pill}`}>
                            {status.replace("_", " ") || "unknown"}
                          </span>
                          <span className="text-[13px] font-medium text-gc-ink break-all">
                            {r.email ?? r.user_email ?? String(r.user_id ?? "").slice(0, 8)}
                          </span>
                          <span className="text-[12px] text-gc-ink-muted">{new Date(r.created_at).toLocaleString()}</span>
                        </div>
                        <div className="mt-1 text-[12px] text-gc-ink-muted">
                          {net.label} · order <span className="font-mono">{String(r.id).slice(0, 8)}</span>
                          {r.user_id && <> · user <span className="font-mono">{String(r.user_id)}</span></>}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-medium text-gc-ink">${Number(r.pay_amount_usd || 0).toFixed(2)}</div>
                        <div className="text-[12px] text-gc-ink-muted">
                          {r.is_upgrade ? (
                            <span className="font-semibold text-gc-blue-deep uppercase">Upgrade: {r.target_plan_id}</span>
                          ) : (
                            <>
                              credit ${Number(r.credit_usd || 0).toFixed(2)}
                              {Number(r.bonus_usd) > 0 && <span className="text-gc-success"> (+${Number(r.bonus_usd).toFixed(2)})</span>}
                            </>
                          )}
                        </div>
                      </div>

                    </div>

                    <div className="mt-3 rounded-lg bg-muted/50 px-3 py-2.5">
                      <div className="text-[12px] text-muted-foreground">Transaction ID</div>
                      {r.tx_hash ? (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <code className="min-w-0 flex-1 break-all font-mono text-[12.5px] text-gc-ink">{String(r.tx_hash)}</code>
                          <button onClick={() => void copy(String(r.tx_hash))} className="rounded-xl border border-gc-line bg-background px-2.5 py-1 text-[12px] hover:bg-gc-panel">
                            Copy
                          </button>
                          <a href={net.explorerTx(String(r.tx_hash))} target="_blank" rel="noreferrer" className="rounded-xl border border-gc-line bg-background px-2.5 py-1 text-[12px] hover:bg-gc-panel">
                            Explorer
                          </a>
                        </div>
                      ) : (
                        <div className="mt-1 text-[12.5px] text-gc-ink-muted">Not submitted yet</div>
                      )}
                    </div>

                    <div className="mt-3 grid gap-2 text-[12.5px] sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <div className="text-[12px] text-muted-foreground">Deposit address</div>
                        <div className="break-all font-mono text-gc-ink">{r.deposit_address ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-[12px] text-muted-foreground">Promo</div>
                        <div className="text-gc-ink">{r.promo_code ?? "—"}</div>
                      </div>
                      <div>
                        <div className="text-[12px] text-muted-foreground">Expires</div>
                        <div className="text-gc-ink">{r.expires_at ? new Date(r.expires_at).toLocaleString() : "—"}</div>
                      </div>
                      <div>
                        <div className="text-[12px] text-muted-foreground">Auto check</div>
                        <div className="text-gc-ink">{r.auto_result?.reason ?? "—"}</div>
                      </div>
                    </div>

                    {r.decided_at && <p className="mt-3 text-sm text-muted-foreground">Reviewed by {r.decided_by??"team"} · {new Date(r.decided_at).toLocaleString()} · credited ${Number(r.credited_usd??0).toFixed(2)}</p>}
                    {r.reject_reason && (
                      <div className="mt-3 rounded-xl bg-gc-red-soft px-3 py-2 text-[12.5px] text-gc-red">Rejected: {r.reject_reason}</div>
                    )}

                    {["pending","verifying","needs_review"].includes(status) && (
                      <div className="mt-3 flex gap-2">
                        <button
                          disabled={busy === r.id || !r.tx_hash}
                          onClick={() => setDecision({row:r,action:"approve"})}
                          className={ops.btnPrimary}
                        >
                          Approve & credit
                        </button>
                        {status !== "rejected" && (
                          <button
                            disabled={busy === r.id}
                            onClick={() => setDecision({row:r,action:"reject"})}
                            className="rounded-xl border border-gc-line px-3.5 py-2 text-[13px] text-gc-ink hover:bg-gc-panel disabled:opacity-50"
                          >
                            Reject
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {rows && visible.length === 0 && <p className="py-8 text-center text-sm text-gc-ink-muted">No payments in this view.</p>}
              {!rows && <p className="py-8 text-center text-sm text-gc-ink-muted">Loading…</p>}
              <div className="flex items-center gap-3"><button className={ops.btn} disabled={page<=1} onClick={()=>void navigate({search:prev=>({...prev,page:page-1})})}>Previous page</button><span className="text-sm">Page {page} · {total} orders</span><button className={ops.btn} disabled={page*50>=total} onClick={()=>void navigate({search:prev=>({...prev,page:page+1})})}>Next page</button></div>
            </div>
          </>
        )}


        {tab === "accounts" && <>
          {!summaryError && <OpsStats items={[{label:"Active plans",value:totals.active_plans??0},{label:"Founding / trial",value:totals.trial_plans??0},{label:"Expired plans",value:totals.expired_plans??0},{label:"All accounts",value:totals.accounts??0}]}/>}
          <div className="flex flex-wrap gap-3 items-center py-3">
            <label className="text-sm">Account status<select aria-label="Account status" className={`${ops.input} mt-1`} value={search.accountStatus} onChange={e=>void navigate({search:prev=>({...prev,accountStatus:e.target.value,page:1})})}>{[["all","All accounts"],["paid","Has paid"],["unpaid","Never paid"],["pending","Awaiting payment / review"],["active","Active plan"],["trial","Founding / trial"],["expired","Expired plan"],["no_plan","No active plan"]].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
            <input aria-label="Search accounts" className={`${ops.input} sm:w-80`} placeholder="Search account name or email" value={query} onChange={e=>setQuery(e.target.value)}/>
          </div>
          <div className={ops.tableWrap}><table className={ops.table}><thead className={ops.thead}><tr>{["Account","Payment history","Approved total","Plan access","Plan ends","Last paid"].map(label=><th key={label} className={ops.th}>{label}</th>)}</tr></thead><tbody>{accountRows.map(r=><tr key={r.user_id} className={ops.tr}><td className={ops.td}><div>{r.full_name||"Account"}</div><div className="text-muted-foreground">{r.email}</div></td><td className={ops.td}>{Number(r.approved_orders)>0?`${r.approved_orders} approved`:"Never paid"}{Number(r.pending_orders)>0&&<div className="text-muted-foreground">{r.pending_orders} awaiting payment / review</div>}</td><td className={ops.td}>${Number(r.paid_total).toFixed(2)}</td><td className={ops.td}>{r.access_status==="trial"?"Founding / trial":r.access_status==="no_plan"?"No active plan":r.access_status} · {r.plan_id||"Free"}</td><td className={ops.td}>{r.plan_ends_at?new Date(r.plan_ends_at).toLocaleString():"—"}</td><td className={ops.td}>{r.last_paid_at?new Date(r.last_paid_at).toLocaleString():"—"}</td></tr>)}</tbody></table></div>
          {!summaryError&&!accountRows.length&&<p className="text-center text-sm py-5">No accounts in this view.</p>}
          <div className="flex items-center gap-3"><button className={ops.btn} disabled={page<=1} onClick={()=>void navigate({search:prev=>({...prev,page:page-1})})}>Previous page</button><span className="text-sm">Page {page} · {accountTotal} accounts</span><button className={ops.btn} disabled={page*50>=accountTotal} onClick={()=>void navigate({search:prev=>({...prev,page:page+1})})}>Next page</button></div>
        </>}

        {tab === "promos" && (
          <>
            <div className="mx-4 mt-5 rounded-xl border border-border p-4 sm:mx-6">
              <div className="text-[13px] font-medium text-gc-ink">Create / update code</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-4">
                <input className={input} placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
                <select className={input} value={form.type} aria-label="Promo type" disabled>
                  <option value="free">Free credit ($)</option>
                </select>
                <input className={input} placeholder="Value" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
                <input className={input} placeholder="Min top-up $" value={form.minTopup} onChange={(e) => setForm({ ...form, minTopup: e.target.value })} />
                <input className={input} placeholder="Max bonus $ (optional)" value={form.maxBonus} onChange={(e) => setForm({ ...form, maxBonus: e.target.value })} />
                <input className={input} placeholder="Total uses (optional)" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} />
                <input className={input} placeholder="Per user limit" value={form.perUserLimit} onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })} />
                <input className={input} type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
                <input className={`${input} sm:col-span-3`} placeholder="Note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                <button onClick={() => void savePromo()} disabled={busy === "promo"} className="rounded-xl bg-gc-blue px-4 py-2 text-sm text-gc-on-blue hover:bg-gc-blue-hover disabled:opacity-50">
                  Save code
                </button>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto px-4 sm:px-6">
              <table className="w-full text-left text-[13px]">
                <thead className="text-gc-ink-muted">
                  <tr>
                    <th className="py-2 pr-3 font-normal">Code</th>
                    <th className="py-2 pr-3 font-normal">Type</th>
                    <th className="py-2 pr-3 font-normal">Value</th>
                    <th className="py-2 pr-3 font-normal">Min</th>
                    <th className="py-2 pr-3 font-normal">Cap</th>
                    <th className="py-2 pr-3 font-normal">Used</th>
                    <th className="py-2 pr-3 font-normal">Expires</th>
                    <th className="py-2 pr-3 font-normal">Active</th>
                  </tr>
                </thead>
                <tbody>
                  {(promos ?? []).map((p) => (
                    <tr key={p.code} className="border-t border-gc-line">
                      <td className="py-2.5 pr-3 font-medium">{p.code}</td>
                      <td className="py-2.5 pr-3">{p.type}</td>
                      <td className="py-2.5 pr-3">{Number(p.value)}{p.type === "percent" || p.type === "discount" ? "%" : "$"}</td>
                      <td className="py-2.5 pr-3">${Number(p.min_topup_usd).toFixed(2)}</td>
                      <td className="py-2.5 pr-3">{p.max_bonus_usd == null ? "—" : `$${Number(p.max_bonus_usd).toFixed(2)}`}</td>
                      <td className="py-2.5 pr-3">{p.used_count}{p.usage_limit ? ` / ${p.usage_limit}` : ""}</td>
                      <td className="py-2.5 pr-3">{p.expires_at ? new Date(p.expires_at).toLocaleDateString() : "—"}</td>
                      <td className="py-2.5 pr-3">
                        <button
                          onClick={async () => {
                            await togglePromoFn({ data: { code: p.code, active: !p.active, token: opsToken() } });
                            await load();
                          }}
                          className={`rounded-full px-2.5 py-1 text-[12px] ${p.active ? "bg-gc-green-soft text-gc-success" : "bg-gc-panel text-gc-ink-muted"}`}
                        >
                          {p.active ? "Active" : "Disabled"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "config" && (
          <div className="mx-4 my-5 max-w-2xl rounded-xl border border-border p-4 sm:mx-6">
            <div className="text-[13px] font-medium text-gc-ink">Deposit addresses</div>
            <p className="mt-1 text-[12px] text-gc-ink-muted">Users see these on the payment page and auto-verification checks them.</p>
            <div className="mt-4 space-y-3">
              {(["trc20", "bep20", "erc20"] as const).map((k) => (
                <div key={k}>
                  <div className="text-[12px] text-muted-foreground">{networkMeta(k).chain}</div>
                  <input
                    className={`${input} mt-1 w-full`}
                    value={cfg[k]}
                    onChange={(e) => setCfgState({ ...cfg, [k]: e.target.value })}
                    placeholder="Paste wallet address"
                  />
                </div>
              ))}
              <button onClick={() => void saveCfg()} disabled={busy === "cfg"} className="rounded-xl bg-gc-blue px-4 py-2 text-sm text-gc-on-blue hover:bg-gc-blue-hover disabled:opacity-50">
                Save addresses
              </button>
            </div>
          </div>
        )}
      <AlertDialog open={!!decision} onOpenChange={open=>{if(!open&&!busy){setDecision(null);setRejectReason("");}}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{decision?.action==="approve"?"Confirm payment approval":"Reject payment"}</AlertDialogTitle><AlertDialogDescription>{decision?.row.email} · ${Number(decision?.row.pay_amount_usd??0).toFixed(2)} · {decision?.row.target_plan_id||"API credit"}. Approval activates the recorded plan and credit. Check the transaction in Explorer first.</AlertDialogDescription></AlertDialogHeader><code className="break-all text-sm">{decision?.row.tx_hash||"No transaction submitted"}</code>{decision?.action==="reject"&&<label>Rejection reason<textarea aria-label="Rejection reason" className={ops.input} value={rejectReason} onChange={e=>setRejectReason(e.target.value)}/></label>}<AlertDialogFooter><AlertDialogCancel disabled={!!busy}>Cancel</AlertDialogCancel><button className={ops.btnPrimary} disabled={!!busy||(decision?.action==="reject"&&!rejectReason.trim())} onClick={()=>decision&&void decide(String(decision.row.id),decision.action)}>{decision?.action==="approve"?"Confirm approval":"Confirm rejection"}</button></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </OpsPage>
  );
}
