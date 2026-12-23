import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpenCheck,
  BrainCircuit,
  Building2,
  CandlestickChart,
  Code2,
  FileSearch,
  Globe2,
  KeyRound,
  Layers,
  MessageSquare,
  Network,
  Newspaper,
  ScanSearch,
  ShieldCheck,
  Waypoints,
} from "lucide-react";

import { InternalActionLink, type PublicRoute } from "@/components/site/action-link";
import {
  BiosecurityArtwork,
  FieldWave,
  FunnelArtwork,
  LoopArtwork,
  OrbitArtwork,
  StreamWave,
  TunnelArtwork,
} from "@/components/site/dotted-graphics";
import { CheckList, NOTCH, SectionLabel, SitePage, WaveHero } from "@/components/site/page-primitives";
import { Reveal } from "@/components/site/reveal";
import { useAuthUser } from "@/hooks/useAuthUser";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Jenvu — Your AI Trading Workspace" },
      { name: "description", content: "Explore Jenvu: Gold chart analysis, conversational AI, model APIs and free News Trading in one workspace." },
      { property: "og:title", content: "About Jenvu — Your AI Trading Workspace" },
      { property: "og:description", content: "A chart-first Terminal, conversational AI and API access in one connected trading workspace." },
      { property: "og:type", content: "website" }, { property: "og:url", content: "https://jenvu.com/about" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://jenvu.com/about" }],
  }),
  component: AboutPage,
});

const capabilities = [
  { icon: CandlestickChart, label: "Live Terminal" },
  { icon: BrainCircuit, label: "Conversational AI" },
  { icon: Newspaper, label: "News Trading" },
  { icon: Network, label: "Developer API" },
];

const principles = [
  {
    title: "One connected workspace",
    label: "WORKSPACE",
    text: "Terminal, chart AI, News and API, with your account and plan in one place with top models.",
    icon: Layers,
  },
  {
    title: "Limits you can see",
    label: "CLARITY",
    text: "Clear plan allowances for API keys, daily tokens and Terminal indicator hours with daily limits.",
    icon: ShieldCheck,
  },
];

const products: Array<{
  title: string;
  category: string;
  text: string;
  to: PublicRoute;
  link: string;
  icon: typeof CandlestickChart;
}> = [
  {
    title: "Read Gold with the Terminal",
    category: "Charts",
    text: "Structure, liquidity and chart-first ICT/SMC analysis, together in one workspace with best strategies.",
    to: "/dashboard/terminal",
    link: "Open the Terminal",
    icon: CandlestickChart,
  },
  {
    title: "Stay ahead with News Trading",
    category: "Calendar",
    text: "Follow US high-impact releases and explore historical Gold reactions.\u00a0 Pairs follow your plan and ups.",
    to: "/dashboard/news",
    link: "Explore News Trading",
    icon: Newspaper,
  },
  {
    title: "Analyse with chart AI",
    category: "Research",
    text: "A chart AI for Gold, Bitcoin and EUR/USD with technical context, liquidity analysis and clear daily limits.",
    to: "/dashboard/terminal",
    link: "Explore chart AI",
    icon: MessageSquare,
  },
  {
    title: "Build on the Jenvu API",
    category: "Developers",
    text: "Bring reasoning, coding and conversational models into your\u00a0\nown tools and AI products.",
    to: "/platform",
    link: "Explore the API",
    icon: Code2,
  },
];

const securityColumns = [
  {
    title: "Access",
    icon: KeyRound,
    items: ["Google and email sign-in", "Optional two-factor authentication", "Trusted-device and session controls"],
  },
  {
    title: "Oversight",
    icon: ShieldCheck,
    items: ["Usage and spend per key", "Clear administrative controls", "Revocable secret API keys"],
  },
  {
    title: "Assurance",
    icon: Building2,
    items: ["Encrypted traffic with HTTPS/TLS", "Service errors hide provider setup", "Your trading decisions stay yours"],
  },
];

const researchSteps = [
  "Live charts and structured market context",
  "Rule-based analysis with fixed, repeatable rules",
  "Historical reactions presented as context, not promises",
  "The final judgment stays with the trader",
];

const useCases = [
  { title: "Market structure", icon: BrainCircuit, description: "Read swings, liquidity and technical context on one chart.", to: "/dashboard/terminal" as PublicRoute },
  { title: "Economic research", icon: Waypoints, description: "Follow releases and compare historical Gold reactions.", to: "/dashboard/news" as PublicRoute },
  { title: "Trading scripts", icon: Code2, description: "Draft, review and refactor strategy code with supported models.", to: "/platform" as PublicRoute },
  { title: "Chart screenshots", icon: FileSearch, description: "Ask vision-enabled models about charts and documents.", to: "/models" as PublicRoute },
  { title: "Scam investigation", icon: ScanSearch, description: "Review public sources before trusting a website or company.", to: "/scam-check" as PublicRoute },
  { title: "Developer integration", icon: BookOpenCheck, description: "Connect your own software through an OpenAI-compatible API.", to: "/docs" as PublicRoute },
];

function AboutPage() {
  const { user } = useAuthUser();
  return (
    <SitePage>
      <WaveHero
        actions={
          <>
            <InternalActionLink to={user ? "/dashboard" : "/auth"} variant="primary">{user ? "Open dashboard" : "Sign in"}</InternalActionLink>
            <InternalActionLink to="/platform" showArrow={false}>Explore the API</InternalActionLink>
          </>
        }
        artwork={<StreamWave />}
        description="Analysis and support across Terminal, chart AI, News Trading and the Jenvu API, all in one place with different strategies."
        label="About Jenvu"
        title={["Everything you need for", "your trading workspace."]}
      >
        <ul aria-label="Workspace capabilities" className="relative mt-24 grid grid-cols-2 gap-y-3 bg-card px-2 py-2.5 sm:flex sm:flex-wrap sm:gap-y-2">
          {capabilities.map((capability) => {
            const Icon = capability.icon;
            return (
              <li className="flex items-center gap-2 px-3 text-sm font-medium sm:border-l sm:first:border-l-0 sm:first:pl-1" data-testid="workspace-capability" key={capability.label}>
                <span className="inline-flex size-4 shrink-0 items-center justify-center bg-secondary text-secondary-foreground"><Icon aria-hidden="true" className="size-2.5" strokeWidth={1.6} /></span>
                {capability.label}
              </li>
            );
          })}
        </ul>
      </WaveHero>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-28" aria-label="Our approach">
          <SectionLabel icon={<Layers className="size-2.5" />}>Our approach</SectionLabel>
          <div className={`relative mt-4 grid border bg-card md:grid-cols-2 ${NOTCH}`}>
            {principles.map((principle) => {
              const Icon = principle.icon;
              return (
                <article className="flex min-h-[300px] flex-col border-b p-7 sm:p-10 md:border-b-0 md:border-r md:last:border-r-0" key={principle.title}>
                  <div className="flex items-center gap-3"><Icon className="size-5" strokeWidth={1.4} /><p className="text-xs font-semibold tracking-[0.18em]">{principle.label}</p></div>
                  <h2 className="mt-8 max-w-md text-[28px] font-normal leading-tight tracking-[-0.045em]">{principle.title}</h2>
                  <p className="mt-5 max-w-md text-lg leading-8 tracking-[-0.025em] text-muted-foreground">{principle.text}</p>
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="workspace-products-title">
          <SectionLabel icon={<Globe2 className="size-2.5" />}>One platform</SectionLabel>
          <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="workspace-products-title">How we can help.</h2>
          <div className={`relative mt-5 grid border-l border-t bg-card sm:grid-cols-2 lg:grid-cols-4 ${NOTCH}`}>
            {products.map((product) => {
              const Icon = product.icon;
              return (
                <article className="group relative flex min-h-[270px] flex-col border-b border-r p-6 transition-colors duration-300 hover:bg-secondary/45" key={product.title}>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex size-4 items-center justify-center bg-primary text-primary-foreground"><Icon className="size-3" /></span>
                    <span className="border-l pl-3 text-sm text-muted-foreground">{product.category}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-medium leading-7 tracking-[-0.025em]">{product.title}</h3>
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">{product.text}</p>
                  <InternalActionLink className="mt-auto self-start" to={product.to}>{product.link}</InternalActionLink>
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="security-title">
          <SectionLabel icon={<ShieldCheck className="size-2.5" />}>Security &amp; control</SectionLabel>
          <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="security-title">Clear controls without hidden complexity.</h2>
          <p className="mt-4 max-w-[690px] text-base leading-7 text-muted-foreground">Manage your account, keys and usage from one dashboard while keeping every trading decision under your own control.</p>
          <div className="mt-6 grid border md:grid-cols-3">
            {securityColumns.map((column) => {
              const Icon = column.icon;
              return (
                <article className="border-b p-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0" key={column.title}>
                  <Icon aria-hidden="true" className="size-5" strokeWidth={1.4} />
                  <h3 className="mb-5 mt-4 text-xl font-medium tracking-[-0.025em]">{column.title}</h3>
                  <CheckList items={column.items} />
                </article>
              );
            })}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="research-title">
          <SectionLabel icon={<FileSearch className="size-2.5" />}>Market research</SectionLabel>
          <div className="mt-4 grid border lg:grid-cols-2">
            <div className="p-7 lg:pr-12">
              <h2 className="max-w-lg text-[30px] font-normal leading-tight tracking-[-0.045em]" id="research-title">From a live chart to a structured assessment.</h2>
              <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">Jenvu brings charts, technical context, economic releases and conversational models together so you can research a market question without losing the underlying evidence.</p>
              <div className="mt-7"><CheckList items={researchSteps} /></div>
            </div>
            <div className="relative min-h-[300px] overflow-hidden border-t bg-card lg:min-h-[390px] lg:border-l lg:border-t-0"><BiosecurityArtwork className="pointer-events-none absolute inset-0 size-full" /></div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="controls-title">
          <div className={`relative border bg-card ${NOTCH}`}>
            <div className="relative flex min-h-[230px] flex-col justify-end overflow-hidden border-b p-6 sm:p-8">
              <FunnelArtwork />
              <div className="relative z-10">
                <SectionLabel icon={<ShieldCheck className="size-2.5" />}>Responsible use</SectionLabel>
                <h2 className="mt-2 text-[28px] font-normal leading-[1.25] tracking-[-0.045em] sm:text-[32px]" id="controls-title">The controls your<br />research requires.</h2>
              </div>
            </div>
            <div className="grid md:grid-cols-2">
              <p className="border-b p-6 text-lg leading-8 tracking-[-0.025em] sm:p-8 sm:text-xl md:min-h-[230px] md:border-b-0 md:border-r">Charts and model responses support research; they do not guarantee accuracy, execution or trading profits. Review the evidence and manage your own risk.</p>
              <div className="p-6 sm:p-8"><CheckList items={["Visible plan allowances", "Usage and key controls", "Historical context, not predictions", "No guaranteed returns"]} /></div>
            </div>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto mt-24 max-w-[1232px] px-6 sm:mt-32" aria-labelledby="use-cases-title">
          <SectionLabel icon={<Building2 className="size-2.5" />}>Use cases</SectionLabel>
          <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="use-cases-title">From the first question to the final review.</h2>
          <div className={`relative mt-5 grid gap-px border bg-border sm:grid-cols-2 lg:grid-cols-4 ${NOTCH}`}>
            {useCases.map((useCase, index) => (
              <article className={`group relative flex min-h-[230px] flex-col overflow-hidden bg-card p-6 transition-colors duration-300 hover:bg-secondary/60 ${index < 2 ? "lg:col-span-2" : ""}`} data-testid="use-case" key={useCase.title}>
                {index === 0 ? <TunnelArtwork /> : null}
                {index === 1 ? <LoopArtwork /> : null}
                <div className="relative z-10 flex flex-1 flex-col items-start">
                  <useCase.icon className="mb-4 size-5" strokeWidth={1.4} />
                  <h3 className="text-[15px] font-medium tracking-[-0.02em]">{useCase.title}</h3>
                  <p className="mt-4 max-w-[260px] text-sm leading-6 text-muted-foreground">{useCase.description}</p>
                  <InternalActionLink aria-label={`Learn more about ${useCase.title.toLowerCase()}`} className="mt-auto" to={useCase.to}>Learn more</InternalActionLink>
                </div>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto my-24 max-w-[1232px] px-6 sm:my-32" aria-labelledby="next-title">
          <div className={`relative border bg-card ${NOTCH}`}>
            <OrbitArtwork />
            <div className="relative z-10 p-6 sm:p-8">
              <h2 className="max-w-2xl text-[28px] font-normal leading-tight tracking-[-0.045em]" id="next-title">Ready to explore your Jenvu workspace?</h2>
              <div className="mt-8 grid md:grid-cols-2">
                <article className="border-b border-r p-6">
                  <h3 className="text-xl font-medium">Existing members</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">Sign in to open your Terminal, models, usage and account controls.</p>
                  <InternalActionLink className="mt-6" to={user ? "/dashboard" : "/auth"} variant="primary">{user ? "Open dashboard" : "Sign in"}</InternalActionLink>
                </article>
                <article className="border-b border-r p-6">
                  <h3 className="text-xl font-medium">Plans &amp; access</h3>
                  <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">New Founding applications are closed; current monthly plans remain available to review.</p>
                  <InternalActionLink className="mt-6" to="/pricing">View pricing</InternalActionLink>
                </article>
              </div>
            </div>
          </div>
        </section>
      </Reveal>
    </SitePage>
  );
}
