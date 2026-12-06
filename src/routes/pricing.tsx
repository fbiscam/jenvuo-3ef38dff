import { FUNDED_TIERS, FUNDED_ACCOUNT_SIZES, fundedTierForBalance } from "@/lib/funded-tiers";
import type { PaidPlanId } from "@/lib/plan-features";
import { DAILY_DRAWDOWN_PCT, DAILY_TARGET_PCT, MT5_PLANS } from "@/lib/mt5-licenses";
import { showBuyBlocked } from "@/components/BuyNowButton";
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
import { JxBotLogo, NewsLogo, PlatformLogo, TerminalLogo } from "@/components/brand/ProductLogos";
import { RELEASES_PER_EVENT } from "@/lib/news-impact";
import openAiLogo from "@/assets/model-logos/openai.svg";
import grokLogo from "@/assets/model-logos/grok.svg";
import claudeLogo from "@/assets/model-logos/claude-color.svg";

const SANS = "font-['Google_Sans_Flex','Google_Sans','Product_Sans','Poppins',system-ui,sans-serif]";

export const FAQ = [
  ["Is this financial advice?", "No. Jenvu is an analysis tool. Every setup is for educational purposes and you remain responsible for your own trades."],
  ["How do I get access?", "Jenvu is invite-only. Apply through the Founding Program; existing approved members sign in. One person may hold only one account. Public monthly tiers: Pro, Elite, Ultra, Premium and VIP."],
  ["What do the plans include?", `Five tiers include JX Bot, News, AI models and Terminal indicators. API credit equals 25% of price: Pro $${PLAN_API_CREDIT.pro.toFixed(2)}, Elite $${PLAN_API_CREDIT.elite.toFixed(2)}, Ultra $${PLAN_API_CREDIT.ultra.toFixed(2)}, Premium $${PLAN_API_CREDIT.premium.toFixed(2)}, VIP $${PLAN_API_CREDIT.vip.toFixed(2)}. Pro includes ${TERMINAL_DAILY_HOURS.pro} Terminal hours; Elite ${TERMINAL_DAILY_HOURS.elite}; higher tiers run all day. Account capacities are $10K, $25K, $50K, $100K and $400K. Monthly subscriptions only; no yearly billing or separate credit top-ups.`],
  ["Who can use the Terminal?", `Every signed-in user can open the Terminal. Its paid indicators run for a set time each UTC day by plan: Pro ${TERMINAL_DAILY_HOURS.pro}, Elite ${TERMINAL_DAILY_HOURS.elite} higher tiers all day. Time counts only while one of them is switched on and the Terminal is open; when it is used up they lock and disappear until 00:00 UTC.`],
  ["Is JX Bot included?", `Yes. JX Bot for MetaTrader 5 is included on tiers. Daily caps: Pro ${DAILY_TARGET_PCT.pro}%, Elite ${DAILY_TARGET_PCT.elite}%, Ultra/Premium/VIP ${DAILY_TARGET_PCT.ultra}% of UTC day-start balance per account. Pro permits ${MT5_PLANS.pro.licenses} IPs, Elite ${MT5_PLANS.elite.licenses}, higher tiers ${MT5_PLANS.ultra.licenses}. Each IP binds one MT5 account. H1 entries require swing confirmation, broker sessions and server/news checks. Offline services pause new entries while owned trades retain local protection. Broker fills and profit are never guaranteed; trading can lose money.`],
  ["Is News Trading free?", `Yes. The News Trading page is free on every plan, at no extra cost. It counts down to the next US high-impact release (NFP, CPI, FOMC, PCE, PPI, GDP) and shows how Gold moved after the same kind of result in the last ${RELEASES_PER_EVENT} real releases. It is a read of past reactions, not a promise of the next move.`],
  ["Can I cancel anytime?", "Yes. Plans are month-to-month with no lock-in. You keep access until the end of the period you already paid for."],
  ["What markets are covered?", "The Terminal covers Gold (XAU/USD), Bitcoin (BTC/USD) and Euro (EUR/USD). "],
];

export const Route = createFileRoute("/pricing")({
  validateSearch: (search: Record<string, unknown>): { tier?: string; account?: number } => ({
    ...(typeof search["tier"] === "string" ? { tier: search["tier"] } : {}),
    ...(Number.isFinite(Number(search["account"])) ? { account: Number(search["account"]) } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Jenvu Pricing — Five Monthly Funded Account Subscription Tiers" },
      { name: "description", content: "Compare five Jenvu monthly tiers from $229 to $2,499, with 25% API credit, H1 JX Bot and account balance capacities. Apply through the invite-only Founding Program." },
      { property: "og:title", content: "Jenvu pricing" },
      { property: "og:description", content: "Compare five monthly Jenvu tiers. Plans include H1 JX Bot, Terminal, News and API credit with account capacities." },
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
  const values = (f: (id: PlanKey) => Mark) => FUNDED_TIERS.map(t => f(t.id));
  const all = FUNDED_TIERS.map(() => true);
  return [
    { title: "Usage", icon: null, rows: [
      { f: "Account balance capacity (per MT5 account)", v: FUNDED_TIERS.map(t => `Up to ${t.label}`) },
      { f: "Monthly API credit", v: FUNDED_TIERS.map(t => `$${t.credit.toFixed(2)}`) },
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
      { f: "Paid indicators each UTC day", v: values(id => H(TERMINAL_DAILY_HOURS[id])) },
      { f: "Fresh liquidity sweep", v: all },
      { f: "Swing price action verdicts", v: all },
      { f: "Zone + FVG with non-overlapping BSL / SSL", v: all },
      { f: "Ask Jenvu on the chart", v: all },
    ] },
    { title: "JX Bot (MT5)", icon: "bot", rows: [
      { f: "MT5 IP licenses", v: values(id => String(MT5_PLANS[id].licenses)) },
      { f: "Daily profit cap per account", v: values(id => `${DAILY_TARGET_PCT[id]}%`) },
      { f: "H1 swings with sweep or price-action confirmation", v: all },
      { f: "BTC weekends (broker availability required)", v: all },
      { f: "Gold / EURUSD weekend shield", v: all },
      { f: "Server outage pauses new entries, not local protection", v: all },
      { f: `${DAILY_DRAWDOWN_PCT}% server peak-drawdown guard`, v: all },
      { f: "IP verification, no license key", v: all },
      { f: "Live Bot Usage: balance, trades, ON/OFF log", v: all },
    ] },
    { title: "News Trading", icon: "news", rows: [
      { f: "Free on every plan, no extra cost", v: all },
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
  if (icon === "bot") return <JxBotLogo className="h-[18px] w-[18px]" />;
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
  const tierDefault = FUNDED_TIERS.find(t => t.id === tier) ?? FUNDED_TIERS[0];
  const selectedAccount = FUNDED_ACCOUNT_SIZES.find(size => size === account) ?? (tier === "pro" || !tier ? 2500 : tierDefault.maxBalance);
  const selected = fundedTierForBalance(selectedAccount) ?? FUNDED_TIERS[0];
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
  const name = (k: PlanKey) => FUNDED_TIERS.find(t => t.id === k)!.name;
  // The plan the account already holds: a plain white chip, never a green CTA.
  const currentStyle = (small: boolean) => `${small ? smallBase : bigBase} border border-gc-line bg-background text-foreground`;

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
                  ...FUNDED_TIERS.map(({ id: k }) => ({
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
        <div className="mx-auto flex items-center justify-center gap-3.5" aria-label="Terminal, JX Bot, News Trading and Platform">
          {([["Terminal", TerminalLogo], ["JX Bot", JxBotLogo], ["News Trading", NewsLogo], ["Platform", PlatformLogo]] as const).map(([label, Logo]) => (
            <Logo key={label} className="h-[22px] w-[22px] text-foreground" />
          ))}
        </div>
        <h1 className="mt-4 text-[2.8rem] font-medium leading-[1.05] tracking-tight sm:text-[4rem]">Pricing</h1>
        <p className="mx-auto mt-4 max-w-[600px] text-[17px] leading-[1.6] text-gc-ink-muted">Invite-only access. Apply through the Founding Program.</p>
        <p className="mt-3 text-[13px] text-gc-ink-muted">Monthly payments only. Your broker account is not provided by Jenvu.</p>
      </section>


      {/* Account configurator: one selected subscription, not five squeezed cards. */}
      <section id="plans" aria-label="Configure your subscription" className="scroll-mt-24 mx-auto max-w-7xl px-5 pb-16 sm:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="rounded-[24px] bg-gc-surface p-6 sm:p-8">
              <p className="text-[13px] font-medium uppercase tracking-wide text-gc-ink-muted">Your subscription</p>
              <h2 className="mt-3 text-[25px] font-medium tracking-tight">One plan. Your whole trading toolkit.</h2>
              <p className="mt-3 max-w-[490px] text-[15px] leading-relaxed text-gc-ink-muted">JX Bot, Terminal, News and AI API access in one monthly subscription. Choose your existing broker account size below.</p>
              <div className="mt-6 flex flex-wrap gap-2" aria-label="Included products">
                {([["JX Bot", JxBotLogo], ["Terminal", TerminalLogo], ["News", NewsLogo], ["AI API", PlatformLogo]] as const).map(([label, Logo]) => <span key={label} className="inline-flex items-center gap-2 rounded-full border border-gc-line bg-background px-3 py-2 text-[13px]"><Logo className="h-4 w-4" />{label}</span>)}
              </div>
            </div>
            <div className="rounded-[24px] bg-gc-surface p-6 sm:p-8">
              <h2 className="text-[16px] font-medium">Account size</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-gc-ink-muted">Same monthly price within each bracket. Capacity applies per licensed MT5 account.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Account size options">
                {FUNDED_ACCOUNT_SIZES.map(size => {
                  const option = fundedTierForBalance(size)!;
                  const active = selectedAccount === size;
                  return <Link key={size} to="/pricing" search={{ tier: option.id, account: size }} aria-current={active ? "true" : undefined} className={`flex min-w-0 flex-col rounded-[14px] border px-4 py-4 transition ${active ? "border-foreground bg-foreground text-background" : "border-gc-line bg-background text-foreground hover:border-foreground"}`}>
                    <span className={`text-[20px] font-medium tracking-tight ${active ? "text-background!" : "text-foreground"}`}>${size / 1000}K</span>
                    <span className={`mt-1 text-[12px] ${active ? "text-background! opacity-75" : "text-gc-ink-muted"}`}>{money(option.price)}/mo</span>
                  </Link>;
                })}
              </div>
              <div className="mt-6 border-t border-gc-line pt-5">
                <span className="text-[13px] text-gc-ink-muted">Selected bracket</span>
                <p className="mt-1 text-[17px] font-medium" data-testid="selected-bracket">{selected.range} · {selected.name}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 rounded-[24px] bg-gc-surface p-6 text-[13px] sm:p-8">
              {["News Trading included", "BTC weekends, broker permitting", "Outage entry protection", "Monthly, no lock-in"].map(label => <span key={label} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{label}</span>)}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <div className="rounded-[24px] bg-gc-surface p-5 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3 px-2">
                <h2 className="text-[16px] font-medium">Plan details</h2>
                <span className="rounded-full border border-gc-line px-3 py-1 text-[12px]">{selected.name}</span>
              </div>
              <dl data-testid="plan-details" className="space-y-1">
                {[
                  ["Daily profit target cap", `${selected.targetPct}% of day-start balance`],
                  ["Server peak-drawdown guard", `${DAILY_DRAWDOWN_PCT}%`],
                  ["Initial SL distance caps", "Gold $6.50 · BTC $350 · EUR/USD 18 pips"],
                  ["Profit protection ladder", "+$10 protects $5; each +$5 raises the floor"],
                  ["Weekend policy", "BTC permitted; Gold / EURUSD shielded"],
                  ["News & outage protection", "New entries paused; local protection continues"],
                  ["Monthly API credit · 25%", `$${selected.credit.toFixed(2)}`],
                  ["Terminal indicators", H(TERMINAL_DAILY_HOURS[selected.id])],
                  ["MT5 IP licenses", `${MT5_PLANS[selected.id].licenses} IPs · one account per IP`],
                  ["API keys · requests per minute", `${PLAN_API_KEYS[selected.id]} keys · ${PLAN_API_RPM[selected.id]} RPM`],
                  ["Daily token ceiling", `${TOKENS(selected.id)} · wallet balance also applies`],
                ].map(([label,value], i) => <div key={label} className={`grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-center gap-4 rounded-xl px-4 py-3.5 ${i % 2 === 0 ? "bg-background" : ""}`}><dt className="text-[12px] leading-relaxed text-gc-ink-muted sm:text-[13px]">{label}</dt><dd className="text-right text-[12px] font-medium leading-relaxed sm:text-[13px]">{value}</dd></div>)}
              </dl>
              <p className="mt-5 px-2 text-[11px] leading-relaxed text-gc-ink-muted">Targets are safety caps, not promised returns. SL caps are price distances, not guaranteed cash-loss limits. Trading involves risk; broker fills and exits are not guaranteed.</p>
            </div>
            <div className="rounded-[24px] bg-gc-surface p-6 sm:p-8" data-testid="subscription-summary">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[22px] font-medium tracking-tight">${selectedAccount / 1000}K account</h2>
                <span className="rounded-full border border-gc-line bg-background px-3 py-1.5 text-[12px]">25% API credit included</span>
              </div>
              <div className="mt-5 flex flex-wrap items-baseline gap-2">
                <span className="text-[42px] font-medium leading-none tracking-tight" data-testid="selected-price">{money(selected.price)}</span>
                <span className="text-[14px] text-gc-ink-muted">/ month</span>
              </div>
              <p className="mt-3 text-[14px] text-gc-ink-muted" data-testid="selected-credit">${selected.credit.toFixed(2)} API credit each month · {selected.name}</p>
              <div className="mt-6 [&_a]:h-12 [&_a]:bg-foreground [&_a]:text-background [&_button]:h-12">{planCta(selected.id)}</div>
              <p className="mt-4 text-[11px] leading-relaxed text-gc-ink-muted">Prices in USD. Jenvu does not provide a funded account. Subscription access begins after payment approval.</p>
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
        <h2 className="text-[30px] font-medium leading-tight tracking-tight sm:text-[40px]">Frequently asked questions</h2>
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

