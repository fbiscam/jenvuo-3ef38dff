import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CandlestickChart, Check, Code2, Globe2, Layers3, Minus, Plus, ShieldCheck } from "lucide-react";
import { BuyNowButton } from "@/components/BuyNowButton";
import { InternalActionLink } from "@/components/site/action-link";
import { CheckList, NOTCH, SectionLabel, SitePage, WaveHero } from "@/components/site/page-primitives";
import { ColossusArtwork, OrbitArtwork, StreamWave } from "@/components/site/dotted-graphics";
import { Reveal } from "@/components/site/reveal";
import { TERMINAL_PLANS } from "@/lib/funded-tiers";
import { PLAN_API_KEYS } from "@/lib/free-plan";
import { PLAN_API_RPM, PLAN_DAILY_TOKEN_LIMITS } from "@/lib/plan-entitlements";

const plan = TERMINAL_PLANS[0]!;
export const FAQ = [
  ["What is included in the plan?", "Ultra is $199 per 30-day month, with 24/7 Terminal access, all technical indicators, market-structure tools, news for Gold, Bitcoin and EUR/USD, JX Bot for XAUUSD M30, and $47 of API credit."],
  ["Does 24/7 access mean markets are always open?", "No. Your Terminal tools have no daily time cap while your paid plan is active. Market trading hours and provider availability still apply; Gold and forex close on weekends."],
  ["How does the $47 API credit work?", "Each approved monthly plan payment adds $47 of API credit. AI usage costs $9.57 per million actual tokens. API requests and daily token limits still apply; AI needs sufficient credit."],
  ["Are all indicators included?", "Yes. Use trend, momentum, volume and volatility indicators, plus High/Low, BOS/CHoCH, Swing price action and Fresh sweep. Fresh FVG remains an optional indicator, not a separate strategy. Your chart starts clean; enable the tools you need."],
  ["What happens to my existing plan?", "Previously purchased plans remain readable until their term ends. New purchases use the single Ultra plan; already-created payment orders keep their original terms."],
  ["Does Jenvu place trades or guarantee profit?", "The Terminal provides research; JX Bot is an optional MT5 Expert Advisor for automated Gold M30 execution after setup and demo testing. Neither signals nor automation guarantees profit. You remain responsible for trades, broker fills and risk."],
  ["How does JX Bot manage trades?", "Gold M30 uses closed-candle High/Low, Price Action and Sweep confirmation, Pakistan-time entry pauses and a high-impact news pause of 30 minutes either side. At 1R it requests a 70% partial close and trails the remainder by 1R steps. Broker lot steps can change the actual split; the M30 compiled customer release awaits MetaEditor and demo verification. Maximum 2 active IPs per user; paid plan required. Only MyIP and InpMagic inputs; source-free preset and PDF at the JX Bot page."],
  ["Can I cancel?", "Plans last 30 days. Only an approved payment renews access; no yearly subscription or separate credit top-up is offered. Review our cancellation and refund policies before purchasing."],
] as const;

export const Route = createFileRoute("/pricing")({
  validateSearch: (search: Record<string, unknown>): { tier?: string; account?: number } => ({
    ...(typeof search["tier"] === "string" ? { tier: search["tier"] } : {}),
    ...(Number.isFinite(Number(search["account"])) ? { account: Number(search["account"]) } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Jenvu Pricing — One $199 Terminal Plan" },
      { name: "description", content: "One $199 monthly Jenvu plan: 24/7 Terminal access, all indicators, JX Bot for Gold M30 and $47 API credit. Clear limits, real tools and no profit guarantees." },
      { property: "og:title", content: "Jenvu — One plan. Your whole trading desk." },
      { property: "og:description", content: "$199 per month. All indicators, 24/7 Terminal access and $47 API credit." },
      { property: "og:type", content: "website" }, { property: "og:url", content: "https://jenvu.com/pricing" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/pricing" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }) }],
  }),
  component: PricingPage,
});

const tools = [
  { Icon: CandlestickChart, title: "The complete Terminal", text: "Live Gold, Bitcoin and EUR/USD candles. Every timeframe, clear structure and the chart-aware AI.", items: ["24/7 access while your plan is active", "High/Low, BOS and CHoCH", "Strict Price Action and Liquidity Sweep"] },
  { Icon: Layers3, title: "Every indicator. Your choice.", text: "Start with a clean 30M chart. Add the technical tools that fit your own research not a wall of overlays.", items: ["EMA, SMA, RSI and MACD", "ATR, Bollinger, volume and more", "Supply/demand zones and FVG"] },
  { Icon: Code2, title: "AI built into your workflow", text: "Use supported models in Chat or connect your own tools through the Jenvu API. One wallet, clear usage.", items: ["$47 included monthly API credit", "Revocable API keys and usage visibility", "Reasoning, coding and research models"] },
];

function PricingPage() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <SitePage>
      <WaveHero label="Jenvu pricing" title={["One plan.", "Your whole trading desk."]} description="All your market research tools. One straight forward monthly price. Spend less time comparing tiers and more time for market research." artwork={<StreamWave />} actions={<><Link to="/pricing" hash="plans" className="inline-flex items-center bg-primary px-3 py-2 text-[13px] font-medium text-primary-foreground">Explore the plan</Link><InternalActionLink to="/platform">Explore the API</InternalActionLink></>} />
      <section id="plans" className="pricing-plan-section mx-auto mt-28 max-w-[1232px] scroll-mt-24 px-6" aria-labelledby="plan-heading">
        <SectionLabel icon={<Globe2 className="size-2.5" />}>Everything, connected</SectionLabel>
        <div className={`relative mt-4 grid overflow-hidden border-l border-t md:grid-cols-[1.15fr_1fr] ${NOTCH}`}>
          <div className="relative overflow-hidden border-b border-r bg-feature p-7 text-feature-foreground sm:p-10">
            <ColossusArtwork />
            <div className="relative z-10">
              <span className="inline-flex border border-feature-foreground/30 px-2.5 py-1 text-[11px] tracking-widest">ONE MONTHLY PLAN</span>
              <h2 id="plan-heading" className="mt-7 text-3xl font-normal tracking-tight">Jenvu {plan.name}</h2>
              <p className="mt-4 max-w-md text-base leading-7">A complete research desk. All indicators, continuous Terminal access, JX Bot for Gold M30 and API credit in one subscription.</p>
              <div className="mt-10 flex items-baseline gap-2"><span data-testid="selected-price" className="text-6xl font-normal tracking-[-.055em]">${plan.price}</span><span className="text-sm">/ month</span></div>
              <p className="mt-3 text-sm">30-day access · Monthly payments only</p>
              <BuyNowButton className="pricing-buy mt-8 inline-flex h-11 w-full items-center justify-center border border-feature-foreground/30 bg-feature-foreground px-5 text-sm font-medium text-feature" />
              <p className="mt-4 text-xs leading-5">Sign in to purchase. Existing verification and account eligibility checks apply.</p>
            </div>
          </div>
          <div className="border-b border-r bg-card p-7 sm:p-10">
            <h3 className="text-xl font-medium">Everything you need, included.</h3>
            <CheckList items={["24/7 Terminal · No daily indicator time cap", "All technical indicators and SMC tools", "High/Low, Price Action and Liquidity Sweep", "Chart-aware AI desk", "JX Bot · Gold XAUUSD M30 · Max 2 IPs", "Gold, Bitcoin and EUR/USD news", `$${plan.credit} monthly API credit`, `${PLAN_API_KEYS.ultra} API keys`, "Docs, Help Center and desk support"]} />
            <dl className="mt-8 border-t text-sm">
              {[["API credit", `$${plan.credit} / month`], ["AI usage", "$9.57 / 1M tokens"], ["Request limit", `${PLAN_API_RPM.ultra} RPM`], ["Daily token limit", `${(PLAN_DAILY_TOKEN_LIMITS.ultra ?? 0) / 1_000_000}M tokens`]].map(([label, value]) => <div className="flex justify-between gap-4 border-b py-3" key={label}><dt>{label}</dt><dd className="text-right" data-testid={label === "API credit" ? "selected-credit" : undefined}>{value}</dd></div>)}
            </dl>
            <p className="mt-5 text-xs leading-5">AI requires sufficient API credit. Continuous tool access does not mean every market is open or every provider is always available.</p>
          </div>
        </div>
      </section>
      <section className="mx-auto mt-20 max-w-[1232px] px-6" aria-labelledby="pricing-bot"><div className="border bg-card p-7"><h2 id="pricing-bot" className="text-2xl font-normal">JX Bot. Included in your plan.</h2><p className="mt-4 max-w-3xl text-sm leading-7">Gold XAUUSD M30 automation, maximum 2 active IPs per user and one MT5 account per IP. Only MyIP and InpMagic settings. Source-free preset and setup PDF available; compiled M30 release awaits demo verification. Active paid plan required; no additional Bot charge.</p><InternalActionLink className="mt-6" to="/jx-bot">Explore JX Bot</InternalActionLink></div></section>
      <Reveal><section className="mx-auto mt-28 max-w-[1232px] px-6" aria-labelledby="tools-heading"><SectionLabel icon={<Layers3 className="size-2.5" />}>Built for your desk</SectionLabel><h2 id="tools-heading" className="mt-2 text-[28px] font-normal tracking-tight sm:text-[32px]">Research without the tier puzzle.</h2><div className={`relative mt-4 grid border-l border-t md:grid-cols-3 ${NOTCH}`}>{tools.map(({ Icon, title, text, items }) => <article key={title} className="flex flex-col border-b border-r bg-card p-6"><Icon className="size-5" aria-hidden /><h3 className="mt-6 text-xl font-medium">{title}</h3><p className="mb-6 mt-4 text-sm leading-6">{text}</p><CheckList items={items} /></article>)}</div></section></Reveal>
      <Reveal><section className="mx-auto mt-28 max-w-[1232px] px-6" aria-labelledby="control-heading"><div className={`relative grid overflow-hidden border-l border-t md:grid-cols-2 ${NOTCH}`}><article className="relative overflow-hidden border-b border-r bg-card p-8"><OrbitArtwork /><div className="relative z-10"><ShieldCheck className="size-5" /><h2 id="control-heading" className="mt-5 text-2xl font-normal">Clear terms. Your decisions.</h2><p className="mt-4 max-w-md text-sm leading-6">One account, one transparent plan. See your spend, revoke your keys and keep control of your research. Optional MT5 automation stays under your control.</p></div></article><article className="border-b border-r bg-card p-8"><h3 className="text-xl font-medium">A workspace, not a promise.</h3><p className="mt-4 text-sm leading-6">Market signals and model responses provide context—not certainty. Review the evidence and your own risk before any trade.</p><div className="mt-6 flex flex-wrap gap-4"><InternalActionLink to="/disclaimer">Risk disclaimer</InternalActionLink><InternalActionLink to="/refund">Refund policy</InternalActionLink></div></article></div></section></Reveal>
      <section className="mx-auto my-28 max-w-[1232px] px-6" aria-labelledby="faq-heading"><SectionLabel icon={<Check className="size-2.5" />}>The details</SectionLabel><h2 id="faq-heading" className="mt-2 text-[28px] font-normal sm:text-[32px]">Frequently asked questions.</h2><div className={`relative mt-5 border-t ${NOTCH}`}>{FAQ.map(([q, a], i) => <div key={q} className="border-b"><button type="button" aria-expanded={open === i} aria-controls={`pricing-answer-${i}`} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-6 py-5 text-left text-base"><span>{q}</span>{open === i ? <Minus className="size-4 shrink-0" /> : <Plus className="size-4 shrink-0" />}</button><div id={`pricing-answer-${i}`} hidden={open !== i}><p className="max-w-3xl pb-6 text-sm leading-7">{a}</p></div></div>)}</div><div className="mt-8 flex gap-4"><Link to="/contact" className="text-sm underline underline-offset-4">Talk to us</Link><Link to="/help" className="text-sm underline underline-offset-4">Visit the Help Center</Link></div></section>
    </SitePage>
  );
}
