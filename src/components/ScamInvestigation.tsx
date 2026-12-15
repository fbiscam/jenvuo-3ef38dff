import { useState } from "react";
import { Link, useSearch, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Building2, Globe2, Mail, MessageSquareText, CreditCard, UserRoundSearch, Search, Loader2, ArrowUpRight, ShieldCheck, Copy, Check } from "lucide-react";
import { scamToolCheck, type ScamToolResult } from "@/lib/scam-check/scam-tool.functions";
import { scamCheck } from "@/lib/scam-check/scam-check.functions";
import { ScamEvidence } from "./ScamEvidence";

type Kind = "broker" | "link" | "seller" | "payment" | "email" | "text";
const TOOLS = [
  { kind: "broker", name: "Company / Broker", icon: Building2, placeholder: "Enter the exact company or broker name", hint: "Compare company claims with independent reviews and public regulator sources." },
  { kind: "link", name: "Website / Link", icon: Globe2, placeholder: "https://example.com", hint: "Check domain warning signs and research the website's public reputation." },
  { kind: "seller", name: "Seller / Account", icon: UserRoundSearch, placeholder: "Seller name, public handle or channel", hint: "Screen identity and high-pressure trading promises. No private handle lookup is performed." },
  { kind: "payment", name: "Payment request", icon: CreditCard, placeholder: "Describe the requested payment method", hint: "Screen irreversible transfers and payment pressure. This is not a wallet blacklist lookup." },
  { kind: "email", name: "Email sender", icon: Mail, placeholder: "sender@example.com", hint: "Check sender patterns and impersonation. Email addresses are not sent to web search." },
  { kind: "text", name: "Message", icon: MessageSquareText, placeholder: "Paste the message you want to review…", hint: "Check urgency, phishing and payment language. Remove passwords, OTPs and personal details." },
] as const;
type Report = Omit<ScamToolResult, "kind" | "flags"> & { flags: Array<{ label: string; detail: string; severity: "low" | "medium" | "high" | "info" }> };
export function ScamInvestigation({ compact = false }: { compact?: boolean }) {
  const search = useSearch({ strict: false });
  const navigate = useNavigate();
  const kind: Kind = TOOLS.find(t => t.kind === search.tool)?.kind ?? (compact ? "broker" : "link");
  const [value, setValue] = useState("");
  const [webResearch, setWebResearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Report | null>(null);
  const [copied, setCopied] = useState(false);
  const tool = TOOLS.find(t => t.kind === kind)!;
  const runTool = useServerFn(scamToolCheck);
  const runCheck = useServerFn(scamCheck);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!value.trim() || loading) return;
    setLoading(true); setError(""); setResult(null); setCopied(false);
    try {
      if (kind === "email" || kind === "text") {
        const response = await runCheck({ data: { kind, value: value.trim(), webResearch: false } });
        setResult({ ...response, flags: response.signals, checklist: ["Verify the sender using an independently found official contact.", "Never share passwords, OTPs or recovery phrases."] });
      } else setResult(await runTool({ data: { kind, value: value.trim(), webResearch } }));
    } catch { setError("The check could not be completed. Sign in to use the tools, then try again. Your input has been kept."); }
    finally { setLoading(false); }
  }
  async function copy() {
    if (!result) return;
    try { await navigator.clipboard.writeText([`Jenvu Scam Check: ${result.subject}`, `Risk indicators: ${result.score}/100`, result.summary, result.recommendation, ...result.flags.map(f => `${f.label}: ${f.detail}`), ...(result.evidence?.sources.map(s => `[${s.id}] ${s.title} ${s.url}`) ?? []), "Automated guidance only; not proof of safety."].join("\n")); setCopied(true); } catch { setError("Copy is not available in this browser. Select the report text to copy it."); }
  }
  const title = result && !result.aiUsed ? "AI unavailable · Review incomplete" : result?.verdict === "scam" ? "High-risk indicators" : result?.verdict === "suspicious" ? "Needs closer scrutiny" : "No obvious flags · Not verified safe";
  return <div style={{ overflowAnchor: "none" }} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
    <div className="min-w-0">
      <section className="overflow-hidden rounded-2xl border border-gc-line bg-background">
        <div className="border-b border-gc-line p-5 sm:p-6"><p className="text-xs text-gc-ink-muted">INVESTIGATION DESK</p><h2 className="mt-2 text-xl font-medium">What would you like to check?</h2><div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">{TOOLS.map(t => <button type="button" key={t.kind} disabled={loading} aria-pressed={kind === t.kind} onClick={() => { navigate({ to: compact ? "/scam-tool" : "/scam-check", search: { tool: t.kind }, resetScroll: false }); setValue(""); setWebResearch(false); setResult(null); setError(""); }} className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-[13px] transition disabled:opacity-50 ${kind === t.kind ? "border-foreground bg-foreground text-background" : "border-gc-line hover:bg-gc-surface"}`}><t.icon size={16} className="shrink-0" />{t.name}</button>)}</div></div>
        <form onSubmit={submit} className="p-5 sm:p-6"><label htmlFor="scam-subject" className="text-sm font-medium">{tool.name}</label><p className="mt-2 text-sm leading-relaxed text-gc-ink-muted">{tool.hint}</p>
          {kind === "text" ? <textarea id="scam-subject" disabled={loading} value={value} onChange={e => setValue(e.target.value)} placeholder={tool.placeholder} maxLength={4000} rows={5} className="mt-4 w-full rounded-xl border border-gc-line bg-gc-surface p-4 text-sm outline-hidden focus:ring-2 focus:ring-foreground" /> : <input id="scam-subject" disabled={loading} value={value} onChange={e => setValue(e.target.value)} placeholder={tool.placeholder} maxLength={2000} autoCapitalize="off" autoCorrect="off" spellCheck={false} className="mt-4 w-full rounded-xl border border-gc-line bg-gc-surface p-4 text-sm outline-hidden focus:ring-2 focus:ring-foreground" />}
          {(kind === "broker" || kind === "link") && <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-gc-line p-4 text-sm"><input type="checkbox" checked={webResearch} disabled={loading} onChange={e => setWebResearch(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-foreground" /><span><span className="font-medium">Search public web evidence</span><span className="mt-1 block text-xs leading-relaxed text-gc-ink-muted">Send only the company name or website domain to Firecrawl for public reviews and regulator-source searches. URL paths, query strings and private messages are not searched. Search and AI usage may use workspace credits.</span></span></label>}
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs text-gc-ink-muted">Sign-in required · No report saved by Jenvu</span><button type="submit" disabled={loading || !value.trim()} className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm text-background disabled:opacity-40">{loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}{loading ? "Investigating…" : "Run investigation"}</button></div>
          {loading && <p role="status" className="mt-4 text-sm text-gc-ink-muted">{webResearch ? "Looking up public sources, then reviewing evidence with AI…" : "Reviewing patterns and warning signs with AI…"}</p>}
        </form>
      </section>
      {error && <div role="alert" className="mt-4 rounded-xl border border-gc-line bg-gc-surface p-4 text-sm">{error} <Link to="/auth" className="ml-2 underline">Sign in</Link></div>}
      {result && <section aria-label="Investigation report" className="mt-5 rounded-2xl border border-gc-line bg-background p-5 sm:p-7"><div className="flex flex-wrap justify-between gap-4"><div><p className="text-xs text-gc-ink-muted">INVESTIGATION REPORT</p><h2 className="mt-2 text-xl font-medium">{title}</h2><p className="mt-2 break-all text-xs text-gc-ink-muted">{result.subject}</p></div><button onClick={copy} aria-label="Copy report" className="inline-flex items-center gap-2 self-start rounded-full border border-gc-line px-3 py-2 text-xs">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy report"}</button></div>
        <div className="mt-5 grid gap-4 rounded-xl bg-gc-surface p-4 sm:grid-cols-3"><div><p className="text-xs text-gc-ink-muted">Risk indicators</p><p className="mt-1 text-2xl tabular-nums">{result.score}<span className="text-sm text-gc-ink-muted"> /100</span></p></div><div><p className="text-xs text-gc-ink-muted">Review method</p><p className="mt-2 text-sm">{result.aiUsed ? "Patterns + AI" : "Patterns only"}</p></div><div><p className="text-xs text-gc-ink-muted">Evidence coverage</p><p className="mt-2 text-sm">{result.evidence?.status === "found" ? `${result.evidence.sources.length} public sources` : "Limited · not verified"}</p></div></div>
        <p className="mt-5 text-[15px] leading-relaxed">{result.summary}</p><div className="mt-5 rounded-xl border border-gc-line p-4"><p className="text-xs text-gc-ink-muted">RECOMMENDED NEXT STEP</p><p className="mt-2 text-sm leading-relaxed font-medium">{result.recommendation}</p></div>
        <h3 className="mt-6 text-base font-medium">Evidence & warning signs</h3>{result.flags.length ? <div className="mt-3 space-y-3">{result.flags.map((f,i) => <div key={`${f.label}-${i}`} className="rounded-xl bg-gc-surface p-4"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-gc-line bg-background px-2 py-1 text-[10px] uppercase">{f.severity}</span><p className="text-sm font-medium">{f.label}</p></div><p className="mt-2 text-sm leading-relaxed text-gc-ink-muted">{f.detail}</p></div>)}</div> : <p className="mt-3 text-sm text-gc-ink-muted">No pattern flags were detected. That is not a safety guarantee.</p>}
        <ScamEvidence evidence={result.evidence} /><h3 className="mt-6 text-base font-medium">Before you send money</h3><ul className="mt-3 space-y-2">{result.checklist.map((c,i) => <li key={i} className="flex gap-3 text-sm leading-relaxed text-gc-ink-muted"><span className="tabular-nums">0{i+1}</span>{c}</li>)}</ul>{result.note && <p className="mt-5 rounded-lg bg-gc-surface p-3 text-xs text-gc-ink-muted">{result.note}</p>}<p className="mt-5 text-xs leading-relaxed text-gc-ink-muted">This is automated risk guidance, not a verified blacklist, licence certificate or guarantee that a deposit is safe. Never rely on one score alone.</p>
      </section>}
    </div>
    <aside className="space-y-4"><section className="rounded-2xl bg-gc-surface p-6"><ShieldCheck size={26} /><h2 className="mt-4 text-lg font-medium">Evidence before trust.</h2><p className="mt-3 text-sm leading-relaxed text-gc-ink-muted">A polished website is not a licence. A low score is not proof. Check the claims, compare sources and protect your money.</p><div className="mt-6 space-y-5">{[["01", "Screen the details", "Patterns in domains, messages and payment demands."], ["02", "Research the public record", "Opt-in website and company searches with source links."], ["03", "Review, then verify", "AI explains the evidence and your next checks."]].map(([n,h,p]) => <div key={n} className="flex gap-3"><span className="text-xs text-gc-ink-muted">{n}</span><div><h3 className="text-sm font-medium">{h}</h3><p className="mt-1 text-xs leading-relaxed text-gc-ink-muted">{p}</p></div></div>)}</div></section><section className="rounded-2xl border border-gc-line p-5"><p className="text-sm font-medium">Pause if they ask for</p><ul className="mt-3 space-y-2 text-sm text-gc-ink-muted"><li>Passwords or recovery phrases</li><li>Fees to unlock a withdrawal</li><li>Guaranteed daily returns</li><li>Urgent, irreversible payments</li></ul><Link to="/help" className="mt-5 inline-flex items-center gap-1 text-xs underline">Visit the Help Center <ArrowUpRight size={13} /></Link></section></aside>
  </div>;
}
