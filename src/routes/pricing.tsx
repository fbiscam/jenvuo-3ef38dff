import { TERMINAL_PLANS } from "@/lib/funded-tiers";
import type { PaidPlanId } from "@/lib/plan-features";
import { showBuyBlocked } from "@/components/BuyNowButton";
import { PurchaseOffers } from "@/components/PurchaseOffers";
import SiteHeader from "@/components/SiteHeader";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import * as React from "react";
import { Check, Minus, Plus } from "lucide-react";

import SiteFooter from "@/components/SiteFooter";
import { useCurrentPlan } from "@/hooks/useCurrentPlan";
import { useUpgradeLock } from "@/hooks/useUpgradeLock";
import { useTrial } from "@/hooks/useTrial";
import { useServerFn } from "@tanstack/react-start";
import { getFoundingMembership } from "@/lib/mt5-licenses.functions";
import { purchaseGate, type PurchaseGate } from "@/lib/founding-bot";
import { PLAN_API_CREDIT, currentPlanBasis, isPaidPlanId, planPrice } from "@/lib/plan-pricing";
import { PLAN_DAILY_TOKEN_LIMITS } from "@/lib/plan-entitlements";
import { PLAN_API_RPM } from "@/lib/plan-entitlements";
import { PLAN_API_KEYS, TERMINAL_DAILY_HOURS } from "@/lib/free-plan";
import { MODEL_CATALOG } from "@/lib/model-catalog";
import { NewsLogo, PlatformLogo, TerminalLogo } from "@/components/brand/ProductLogos";
import { RELEASES_PER_EVENT } from "@/lib/news-impact";
import openAiLogo from "@/assets/model-logos/openai.svg";
import grokLogo from "@/assets/model-logos/grok.svg";
import claudeLogo from "@/assets/model-logos/claude-color.svg";

const SANS = "font-['Google_Sans_Flex','Google_Sans','Product_Sans','Poppins',system-ui,sans-serif]";

export const FAQ = [
  ["Is this financial advice?", "No. Jenvu is an educational analysis workspace. You choose your own trades; neither AI nor chart signals guarantee accuracy or profit."],
  ["How do I get access?", "Apply through the invite-only Founding Program. Approved members sign in; one person may hold one account."],
  ["What do the plans include?", "Pro is $29, Elite $49 and Ultra $79 monthly. Each includes Terminal indicators, the chart AI desk, paid news and API credit equal to 20% of its price: $5.80, $9.80 and $15.80 respectively."],
  ["How many Terminal hours?", "Pro includes 10 hours, Elite 18 hours and Ultra 24 hours each UTC day. Time counts while the visible Terminal is open. At exhaustion indicators and the Terminal AI desk become unclickable until 00:00 UTC."],
  ["What can I analyse?", "Explore candlesticks, technical indicators, swings, BOS/CHoCH, liquidity sweeps, supply/demand and fair value gaps. Ask the AI desk about your chart; live swing labels can move while forming."],
  ["Which news pairs are included?", "Pro includes Gold news, Elite Gold and Bitcoin news, Ultra Gold, Bitcoin and EUR/USD news. Calendar events and historical reactions provide context, not guaranteed predictions."],
  ["How is AI charged?", "Terminal AI requires remaining daily Terminal hours and sufficient API credit. AI usage is $9.57 per million actual tokens; existing daily token and request limits still apply."],
  ["Can I cancel anytime?", "Plans run monthly with no lock-in. No separate credit top-ups or yearly subscriptions are offered."],
];

export const Route = createFileRoute("/pricing")({
  validateSearch: (search: Record<string, unknown>): { tier?: string; account?: number } => ({
    ...(typeof search["tier"] === "string" ? { tier: search["tier"] } : {}),
    ...(Number.isFinite(Number(search["account"])) ? { account: Number(search["account"]) } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Jenvu Pricing — Pro, Elite and Ultra Terminal Plans" },
      { name: "description", content: "Compare Pro $29, Elite $49 and Ultra $79 monthly: 10, 18 and 24 daily Terminal hours, paid news and 20% API credit." },
      { property: "og:title", content: "Jenvu pricing" },
      { property: "og:description", content: "Three monthly plans for Terminal indicators, chart AI, paid news and 20% API credit." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { property: "og:url", content: "https://jenvu.com/pricing" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/pricing" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
        }),
      },
    ],
  }),
  component: PricingPage,
});

type PlanKey = PaidPlanId;
type Mark = boolean | string;
/** One comparison row: values for Free, Pro, Elite, Ultra and Enterprise. */
type Row = { f: string; v: Mark[]; logo?: string; invert?: boolean };
type GroupIcon = "terminal" | "bot" | "news" | "platform" | "models" | null;
type Group = { title: string; icon: GroupIcon; rows: Row[]; bot?: boolean };

const TOKENS = (id: string) => `${PLAN_DAILY_TOKEN_LIMITS[id] / 1_000_000}M`;
const MODEL_COUNT = MODEL_CATALOG.length;

const K = (n: number) => `${n} key${n > 1 ? "s" : ""}`;
const H = (h: number) => (h >= 24 ? "All day" : `${h}h a day`);

function buildGroups(): ReadonlyArray<Group> {
  const values = (f: (id: PlanKey) => Mark) => TERMINAL_PLANS.map(t => f(t.id));
  const all = TERMINAL_PLANS.map(() => true);
  return [
    { title: "Usage", icon: null, rows: [
      { f: "Monthly API credit", v: TERMINAL_PLANS.map(t => `$${t.credit.toFixed(2)}`) },
      { f: "Daily token limit", v: values(id => TOKENS(id)) },
      { f: "Daily tokens reset at 00:00 UTC", v: all },
      { f: "Balance-based quota ($9.57 = 1M tokens)", v: all },
      { f: "API requests per minute", v: values(id => `${PLAN_API_RPM[id]} RPM`) },
      { f: "Usage page in the dashboard", v: all },
    ] },
    { title: "Top AI Models", icon: "models", rows: [
      { f: `${MODEL_COUNT} Jenvu API models`, v: all },
      { f: "Dashboard Chat playground", v: all },
      { f: "Images, documents and file uploads in Chat", v: all },
      { f: "Live web and Google Maps data in Chat", v: all },
      { f: "Senior-reviewed analysis", v: values(id => id !== "pro") },
    ] },
    { title: "Jenvu Terminal", icon: "terminal", rows: [
      { f: "Live Gold, Bitcoin and EUR/USD charts", v: all },
      { f: "TradingView-style candlesticks, all timeframes", v: all },
      { f: "Indicators + AI each UTC day", v: values(id => H(TERMINAL_DAILY_HOURS[id])) },
      { f: "Trend: EMA 20/50/200, SMA and WMA", v: all },
      { f: "Momentum: RSI, MACD and Stochastic", v: all },
      { f: "Volume: RVOL, spikes and VWAP context", v: all },
      { f: "Volatility: ATR, Bollinger and Donchian", v: all },
      { f: "Structure: HH/HL/LH/LL, BOS and CHoCH", v: all },
      { f: "Fresh liquidity sweep", v: all },
      { f: "Swing price action verdicts", v: all },
      { f: "Zone + FVG with non-overlapping BSL / SSL", v: all },
      { f: "Ask Jenvu on the chart", v: all },
    ] },
    { title: "News Trading", icon: "news", rows: [
      { f: "News pairs included", v: values(id => id === "pro" ? "Gold" : id === "elite" ? "Gold + Bitcoin" : "Gold + Bitcoin + EUR/USD") },
      { f: "NFP, CPI, FOMC, PCE, PPI and GDP releases", v: all },
      { f: "Past Gold reactions, not predicted returns", v: all },
    ] },
    { title: "Platform & Support", icon: "platform", rows: [
      { f: "API keys", v: values(id => K(PLAN_API_KEYS[id])) },
      { f: "One account per person", v: all },
      { f: "Help center, docs & Ask Jenvu", v: all },
      { f: "Priority desk support", v: values(id => ["ultra", "premium", "vip"].includes(id)) },
    ] },
  ];
}


const CUSTOM: ReadonlyArray<[string, string]> = [
  ["Custom rate limits", "Tailored throughput for your workload."],
  ["Dedicated support", "Named account team and onboarding."],
  ["Team seats & roles", "Give your desk its own access."],
  ["Custom API models", "Pick the models your coding and analysis tasks need."],
  ["Volume pricing", "Discounts at scale."],
];

function GroupMark({ icon }: { icon: GroupIcon }) {
  if (icon === "terminal") return <TerminalLogo className="h-[18px] w-[18px]" />;
  if (icon === "news") return <NewsLogo className="h-[18px] w-[18px]" />;
  if (icon === "platform") return <PlatformLogo className="h-[18px] w-[18px]" />;
  if (icon === "models") {
    return (
      <span className="flex -space-x-1.5" aria-hidden>
        {[openAiLogo, grokLogo, claudeLogo].map((src, i) => (
          <span key={src} className="flex h-5 w-5 items-center justify-center rounded-full border border-gc-line bg-background">
            <img src={src} alt="" className={`h-3 w-3 ${i < 2 ? "dark:invert" : ""}`} />
          </span>
        ))}
      </span>
    );
  }
  return null;
}

type CompareCol = { key: string; label: string; price: React.ReactNode; ctaFor: (basis: MobileBasis) => React.ReactNode };

/** Mobile compare columns: the left one is always monthly, the right one always yearly. */
const MOBILE_BASES = ["monthly", "monthly"] as const;
type MobileBasis = (typeof MOBILE_BASES)[number];

/** Mobile-only compare table: two plan dropdowns side by side (x.ai pricing style). */
function MobileCompare({ cols, groups, currentPlan, priceOf }: { cols: CompareCol[]; groups: ReadonlyArray<Group>; currentPlan: string | null | undefined; priceOf: (key: string, basis: MobileBasis) => React.ReactNode }) {
  const [a, setA] = React.useState(0);
  const [b, setB] = React.useState(1);
  const picks = [a, b];
  const cell = (v: Mark) =>
    v === true ? <Check className="mx-auto h-3.5 w-3.5 text-foreground" aria-label="Included" />
    : v === false ? <Minus className="mx-auto h-3.5 w-3.5 text-gc-ink-muted/50" aria-label="Not included" />
    : <span className="text-[12px] text-ink-strong">{v}</span>;
  return (
    <div className="mt-10 md:hidden">
      <div className="sticky top-[60px] z-20 grid grid-cols-[1fr_92px_92px] items-end gap-2 border-b border-gc-line bg-background pb-3 pt-3">
        <span className="pb-1 text-[12px] text-gc-ink-muted">Feature</span>
        {picks.map((idx, n) => {
          const c = cols[idx];
          const basis = MOBILE_BASES[n];
          return (
            <div key={n} className="flex flex-col items-center gap-1 text-center">
              <span className={`text-[10px] font-medium uppercase tracking-wide ${"text-gc-ink-muted"}`}>
                Monthly
              </span>
              <select
                aria-label={n === 0 ? "First tier" : "Second tier"}
                value={idx}
                onChange={(e) => (n === 0 ? setA : setB)(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-gc-line bg-background px-2 text-[13px] text-gc-ink"
              >
                {cols.map((o, i) => <option key={o.key} value={i}>{o.label}{currentPlan === o.key ? " ·" : ""}</option>)}
              </select>
              <span className="whitespace-nowrap text-[9.5px] text-gc-ink-muted">{c ? priceOf(c.key, basis) : null}</span>
              <div className="w-full [&_a]:w-full [&_button]:w-full [&_a]:text-[11px] [&_button]:text-[11px]">{c ? c.ctaFor(basis) : null}</div>
            </div>
          );
        })}
      </div>
      {groups.map((g) => (
        <div key={g.title} className="last:[&>div:last-child]:border-b-0">
          <div className="flex items-center gap-2 border-b border-gc-line pb-3 pt-7 text-[13px] font-medium text-gc-ink">
            <GroupMark icon={g.icon} />{g.title}
          </div>
          {g.rows.map((row) => (
            <div key={row.f} className="grid grid-cols-[1fr_92px_92px] items-center gap-2 border-b border-gc-line py-3">
              <span className="text-[12.5px] text-ink-strong">{row.f}</span>
              <span className="text-center">{cell(row.v[a] as Mark)}</span>
              <span className="text-center">{cell(row.v[b] as Mark)}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function PricingPage() {
  const currentPlan = useCurrentPlan();
  const upgradeLock = useUpgradeLock();
  const trial = useTrial();
  const signedOut = currentPlan === null;
  const { tier, account } = Route.useSearch();
  const selected = TERMINAL_PLANS.find(t => t.id === tier) ?? TERMINAL_PLANS[0]!;
  const billing = "monthly" as const;
  // Plans are open to everyone; approved Founding members still waiting on ID verify first.
  const membershipFn = useServerFn(getFoundingMembership);
  const [buyGate, setBuyGate] = React.useState<PurchaseGate>({ canBuy: true, reason: "ok" });
  const navigate = useNavigate();
  React.useEffect(() => {
    if (signedOut) { setBuyGate({ canBuy: true, reason: "ok" }); return; }
    let alive = true;
    membershipFn()
      .then((r) => {
        if (!alive) return;
        setBuyGate(purchaseGate({ isAdmin: !!r.isAdmin, member: !!r.member, verified: !!r.verified, kind: "plan" }));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [signedOut, membershipFn]);


  const money = (n: number) => `$${n.toLocaleString("en-US")}`;
  const [open, setOpen] = React.useState<number | null>(null);

  const bigBase = "flex h-10 w-full items-center justify-center rounded-full text-[15px] font-medium transition";
  const bigStyle = (solid: boolean) =>
    solid ? `${bigBase} bg-foreground text-background hover:opacity-90` : `${bigBase} border border-gc-line bg-background text-foreground hover:bg-gc-pill`;
  // Compare-table pills (xAI style): small grey pill, the highlighted plan in black.
  const smallBase = "flex h-[30px] w-full items-center justify-center whitespace-nowrap rounded-full px-3 text-[13px] font-medium transition";
  const smallStyle = (solid: boolean) =>
    solid ? `${smallBase} bg-foreground text-background hover:opacity-90` : `${smallBase} bg-gc-pill text-foreground hover:bg-gc-line`;
  const name = (k: PlanKey) => TERMINAL_PLANS.find(t => t.id === k)!.name;
  // The plan the account already holds: a plain white chip, never a green CTA.
  const currentStyle = (small: boolean) => `${small ? smallBase : "flex h-11 w-full items-center justify-center whitespace-nowrap rounded-full px-5 text-[13px] font-medium sm:px-6"} border border-gc-line bg-background text-foreground`;

  const planCta = (key: PlanKey, small = false, basis: MobileBasis = "monthly") => {
    const solid = key === "elite";
    const btnBase = small ? smallBase : bigBase;
    const btnStyle = small ? smallStyle : bigStyle;
    const trialPro = trial.active && key === "pro";
    // "Current plan" only belongs to the basis the account is actually billed on (monthly: the
    // Payments page charges the monthly price), so the yearly column never repeats it.
    const basisOfCurrent = currentPlanBasis(currentPlan);
    const onThisBasis = basisOfCurrent === "both" || basisOfCurrent === basis;
    const isCurrent = currentPlan === key && !trialPro && onThisBasis;
    const disabled = currentPlan !== null && !isCurrent && !trialPro && upgradeLock.locked;
    // Pro during a running free trial shows the trial as the user's status.
    const quiet = small ? "bg-gc-pill text-gc-ink-muted" : "border border-gc-line bg-background text-gc-ink-muted";
    if (trialPro) return <div className={`${btnBase} ${quiet}`}>{small ? "On trial" : "You Got Free Trial"}</div>;
    if (isCurrent) return <div className={currentStyle(small)}>Current plan</div>;
    // The plan the account holds, shown under the other billing basis.
    if (currentPlan === key && !trialPro) return <div className={`${btnBase} ${quiet}`}>Monthly plan</div>;
    if (disabled) return <button type="button" disabled className={`${btnBase} cursor-not-allowed ${quiet}`}>Locked in trial</button>;
    if (!signedOut && !buyGate.canBuy) {
      return (
        <button type="button" onClick={() => showBuyBlocked(buyGate.reason === "ok" ? "verify_id" : buyGate.reason, (t) => navigate({ to: t }))} className={btnStyle(solid)}>
          {small ? `Get ${name(key)}` : "Buy now"}
        </button>
      );
    }
    // Visitors apply through Founding; signed-in purchase actions stay unchanged.
    if (signedOut) {
      return (
        <Link to="/founding" className={btnStyle(solid)}>
          Apply now
        </Link>
      );
    }
    return (
      <Link to="/dashboard/pay" search={{ renew: key }} className={btnStyle(solid)}>
        {currentPlan !== null && currentPlan !== "free" ? "Upgrade" : small ? `Get ${name(key)}` : "Buy now"}
      </Link>
    );
  };

  // One price row per plan and billing basis: used by the desktop table and both mobile columns.
  // The mobile columns pass badge=false so the yearly cell stays plain.
  const colPrice = (k: string, basis: "monthly" | "annual", badge = true): React.ReactNode => {
    if (k === "enterprise") return "Custom";
    if (!isPaidPlanId(k)) return "";
    return `${money(planPrice(k))}/month`;
  };

  const groups = buildGroups();
  const cols: CompareCol[] = [
                  ...TERMINAL_PLANS.map(({ id: k }) => ({
                    key: k,
                    label: name(k),
                    price: colPrice(k, billing),
                    ctaFor: (b: MobileBasis) => planCta(k, true, b),
                  })),

                ];

  return (
    <div className={`public-cloudflare min-h-dvh w-full bg-background text-gc-ink ${SANS} antialiased`}>
      <SiteHeader />

      {/* HEADER */}
      <section className="mx-auto max-w-[900px] px-5 pb-10 pt-16 text-center sm:px-8 sm:pt-24">
        <div className="mx-auto flex items-center justify-center gap-3.5" aria-label="Terminal, AI Desk, News Trading and Platform">
          {([["Terminal", TerminalLogo], ["News Trading", NewsLogo], ["Platform", PlatformLogo]] as const).map(([label, Logo]) => (
            <Logo key={label} className="h-[22px] w-[22px] text-foreground" />
          ))}
        </div>
        <h1 className="mt-4 text-[2.8rem] font-medium leading-[1.05] tracking-tight sm:text-[4rem]">Pricing</h1>
        <p className="mx-auto mt-4 max-w-[600px] text-[17px] leading-[1.6] text-gc-ink-muted">Invite-only access. Apply through the Founding Program.</p>
        <p className="mt-3 text-[13px] text-gc-ink-muted">Monthly payments only. Analysis tools, not automated trade execution.</p>
      </section>


      {/* Account configurator: one selected subscription, not five squeezed cards. */}
      <section id="plans" aria-label="Configure your subscription" className="scroll-mt-24 mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="rounded-[24px] bg-gc-surface p-6 sm:p-8">
              <p className="text-[13px] font-medium uppercase tracking-wide text-gc-ink-muted">Your subscription</p>
              <h2 className="mt-3 text-[25px] font-medium tracking-tight">One plan. Your whole trading toolkit.</h2>
              <p className="mt-3 max-w-[490px] text-[15px] leading-relaxed text-gc-ink-muted">Charts, technical indicators, SMC analysis, news and chart AI in one monthly subscription. Choose the daily allowance that fits your research.</p>
              <div className="mt-6 flex flex-wrap gap-2" aria-label="Included products">
                {([["Terminal", TerminalLogo], ["News", NewsLogo], ["AI API", PlatformLogo]] as const).map(([label, Logo]) => <span key={label} className="inline-flex items-center gap-2 rounded-full border border-gc-line bg-background px-3 py-2 text-[13px]"><Logo className="h-4 w-4" />{label}</span>)}
              </div>
            </div>
            <div className="rounded-[24px] bg-gc-surface p-6 sm:p-8">
              <h2 className="text-[16px] font-medium">Daily Terminal allowance</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-gc-ink-muted">One shared daily allowance for indicators and the AI desk. Resets at 00:00 UTC.</p>
              <div className="mt-5 grid grid-cols-3 gap-3" role="group" aria-label="Plan options">
                {TERMINAL_PLANS.map(option => <Link key={option.id} to="/pricing" search={{ tier: option.id }} resetScroll={false} aria-current={selected.id === option.id ? "true" : undefined} className={`flex min-w-0 flex-col rounded-[14px] border px-3 py-4 transition ${selected.id === option.id ? "border-foreground bg-foreground text-background" : "border-gc-line bg-background text-foreground hover:border-foreground"}`}>
                  <span className="text-[17px] font-medium">{option.name}</span>
                  <span className="mt-1 text-[12px]">{money(option.price)}/mo</span>
                  <span className="mt-2 text-[12px]">{TERMINAL_DAILY_HOURS[option.id]}h / day</span>
                </Link>)}
              </div>
              <div className="mt-6 border-t border-gc-line pt-5"><span className="text-[13px] text-gc-ink-muted">Selected plan</span><p className="mt-1 text-[17px] font-medium" data-testid="selected-bracket">{selected.name} · {TERMINAL_DAILY_HOURS[selected.id]} hours daily</p></div>
            </div>
            <div className="grid grid-cols-2 gap-4 rounded-[24px] bg-gc-surface p-6 text-[13px] sm:p-8">
              {["Live three-market charts", "Technicals and SMC tools", "Chart-aware AI desk", "Monthly, no lock-in"].map(label => <span key={label} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{label}</span>)}
            </div>
            <PurchaseOffers compact />
          </div>
          <div className="flex min-w-0 flex-col gap-4" data-testid="pricing-details-column">
            <div className="flex h-full flex-col rounded-[24px] bg-gc-surface p-3 min-[360px]:p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3 px-2">
                <h2 className="text-[16px] font-medium">Plan details</h2>
                <span className="rounded-full border border-gc-line px-3 py-1 text-[12px]">{selected.name}</span>
              </div>
              <dl data-testid="plan-details" className="space-y-1">
                {[
                  ["Terminal + AI", `${TERMINAL_DAILY_HOURS[selected.id]} hours / day`],
                  ["Daily reset", "00:00 UTC"],
                  ["Technical indicators", "EMA, RSI, MACD + more"],
                  ["Market structure", "Swings · BOS / CHoCH"],
                  ["Liquidity", "Sweeps · BSL / SSL"],
                  ["Supply / demand", "Zones + FVG"],
                  ["AI desk", "Chart-aware questions"],
                  ["News pairs", selected.id === "pro" ? "Gold" : selected.id === "elite" ? "Gold + BTC" : "Gold + BTC + EUR/USD"],
                  ["API credit · 20%", `$${selected.credit.toFixed(2)}`],
                  ["API keys", `${PLAN_API_KEYS[selected.id]}`],
                  ["Requests / minute", `${PLAN_API_RPM[selected.id]} RPM`],
                  ["Daily tokens", `${TOKENS(selected.id)}`],
                ].map(([label,value], i) => <div key={label} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-3 py-3.5 ${i % 2 === 0 ? "bg-background" : ""}`}><dt className="min-w-0 whitespace-nowrap text-[11px] text-gc-ink-muted sm:text-[13px]">{label}</dt><dd className="whitespace-nowrap text-right text-[11px] font-medium sm:text-[13px]">{value}</dd></div>)}
              </dl>
              <div className="mt-auto px-2 pt-6" data-testid="subscription-summary">
                <div className="border-t border-gc-line pt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] text-gc-ink-muted">Total · {selected.name}</span>
                  <span className="whitespace-nowrap text-[12px]" data-testid="selected-credit">${selected.credit.toFixed(2)} API credit</span>
                </div>
                <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 min-[360px]:gap-4">
                  <div className="min-w-0 whitespace-nowrap">
                    <span className="text-[24px] font-medium leading-none tracking-tight min-[360px]:text-[28px] sm:text-[38px]" data-testid="selected-price">{money(selected.price)}</span>
                    <span className="ml-1 text-[12px] text-gc-ink-muted">/mo</span>
                  </div>
                  <div className="min-w-[88px] [&_a]:h-11 [&_a]:bg-foreground [&_a]:px-3 [&_a]:text-[13px] [&_a]:text-background [&_button]:h-11">{planCta(selected.id)}</div>
                </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMPARE */}
      <section id="compare" className="scroll-mt-24 mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <h2 className="text-center text-[30px] font-medium leading-tight tracking-tight sm:text-[40px]">Compare features across plans</h2>
        <MobileCompare cols={cols} groups={groups} currentPlan={currentPlan} priceOf={(k, basis) => colPrice(k, basis, false)} />
        <div className="mt-12 hidden overflow-x-auto md:block lg:overflow-visible">
          <table className="w-full min-w-[860px] border-collapse text-[14px] [&_tbody:last-child_tr:last-child]:border-b-0">
            <thead>
              <tr className="border-b border-gc-line">
                <th className="w-[28%] bg-background pb-5 pt-4 text-left align-bottom text-[14px] font-normal text-gc-ink-muted lg:sticky lg:top-[60px] lg:z-20">Feature</th>
                {cols.map((c) => (
                  <th key={c.key} className="bg-background px-1.5 pb-5 pt-4 text-center align-bottom font-normal lg:sticky lg:top-[60px] lg:z-20">
                    <div className="text-[15px] font-medium text-gc-ink">
                      {c.label}
                      {currentPlan === c.key && <span className="ml-1 text-[11px] font-normal text-gc-ink-muted">· current</span>}
                    </div>
                    <div className="mt-1 text-[12.5px] text-gc-ink-muted">{c.price}</div>
                    <div className="mt-3">{c.ctaFor("monthly")}</div>
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.title}>
                <tr className="border-b border-gc-line">
                  <th colSpan={cols.length + 1} className="pb-4 pt-9 text-left text-[15px] font-medium text-gc-ink">
                    <span className="flex items-center gap-2.5">
                      <GroupMark icon={g.icon} />
                      {g.title}
                    </span>
                  </th>
                </tr>
                {g.rows.map((row) => (
                  <tr key={row.f} className="border-b border-gc-line">
                    <td className="py-4 pr-4 text-ink-strong">
                      <span className="flex items-center gap-2.5">
                        {row.logo && <img src={row.logo} alt="" className={`h-4 w-4 shrink-0 ${row.invert ? "dark:invert" : ""}`} />}
                        {row.f}
                      </span>
                    </td>
                    {row.v.map((v, i) => (
                      <td key={i} className="px-1.5 py-4 text-center">
                        {v === true ? (
                          <Check className="mx-auto h-4 w-4 text-foreground" aria-label="Included" />
                        ) : v === false ? (
                          <Minus className="mx-auto h-4 w-4 text-gc-ink-muted/50" aria-label="Not included" />
                        ) : (
                          <span className="text-ink-strong">{v}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      {/* CUSTOM PLAN */}
      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="grid gap-10 border-y border-gc-line py-20 md:grid-cols-2 md:items-center md:gap-14 md:py-24">
          <div>
            <p className="text-[14px] text-gc-ink-muted">Enterprise</p>
            <h2 className="mt-3 text-[30px] font-medium leading-tight tracking-tight sm:text-[36px]">Need a custom plan?</h2>
            <p className="mt-4 max-w-[460px] text-[16px] leading-[1.65] text-gc-ink">
              Talk to our sales team about custom rate limits, team seats, API models and volume pricing for your trading desk.
            </p>
            <Link to="/contact" className="mt-8 inline-flex h-10 items-center justify-center rounded-full bg-foreground px-5 text-[15px] font-medium text-background transition hover:opacity-90">
              Contact Sales
            </Link>
            <p className="mt-4 text-[14px] text-gc-ink-muted">
              Or email <a href="mailto:sales@jenvu.com" className="text-gc-ink underline underline-offset-2">sales@jenvu.com</a>
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {CUSTOM.map(([t, d]) => (
              <li key={t} className="rounded-xl bg-gc-surface px-5 py-5">
                <p className="flex items-center gap-2.5 text-[15px] text-gc-ink">
                  <Check className="h-3.5 w-3.5 shrink-0 text-gc-ink-muted" aria-hidden />
                  {t}
                </p>
                <p className="mt-1.5 pl-6 text-[13px] text-gc-ink-muted">{d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pb-24 pt-14 sm:px-8 md:grid-cols-[1fr_1.6fr] md:gap-14">
        <h2 className="text-[30px] font-medium leading-tight tracking-tight sm:text-[40px]">Frequently questions</h2>
        <div className="border-t border-gc-line">
          {FAQ.map(([q, a], i) => {
            const isOpen = open === i;
            return (
              <div key={q} className="border-b border-gc-line">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left text-[16px] font-medium sm:text-[17px]"
                >
                  {q}
                  <Plus className={`h-5 w-5 shrink-0 text-gc-ink-muted transition-transform ${isOpen ? "rotate-45" : ""}`} />
                </button>
                {isOpen && <p className="pb-6 pr-8 text-[15px] leading-relaxed text-gc-ink-muted">{a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

