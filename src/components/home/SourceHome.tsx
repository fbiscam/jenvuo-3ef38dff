import { Link } from "@tanstack/react-router";
import {
  Bot,
  Building2,
  CandlestickChart,
  Code2,
  Cpu,
  Globe2,
  Newspaper,
  Rss,
  ShieldCheck,
} from "lucide-react";
import { SiBinance, SiTradingview } from "react-icons/si";

import metaTraderLogo from "@/assets/metatrader5-logo.png.asset.json";
import openAiLogo from "@/assets/model-logos/openai.svg";
import claudeLogo from "@/assets/model-logos/claude-color.svg";
import geminiLogo from "@/assets/model-logos/gemini-color.svg";
import deepseekLogo from "@/assets/model-logos/deepseek-color.svg";
import grokLogo from "@/assets/model-logos/grok.svg";
import { useAuthUser } from "@/hooks/useAuthUser";
import { shortTitle, type HomeArticle } from "@/lib/home-articles";
import { DISPLAY_MODEL_CATALOG, PRICE_PER_MILLION } from "@/lib/model-catalog";
import { InternalActionLink, type PublicRoute } from "@/components/site/action-link";
import {
  BiosecurityArtwork,
  ColossusArtwork,
  FunnelArtwork,
  HeroWave,
  OrbitArtwork,
  PartnerArtwork,
  RibbonArtwork,
} from "@/components/site/dotted-graphics";
import { CheckList, NOTCH, SectionLabel, SitePage } from "@/components/site/page-primitives";
import { JxFace } from "@/components/jxbot/JxBotFeatures";
import { Reveal } from "@/components/site/reveal";

const MODEL_LOGOS = [
  { name: "MetaTrader 5", src: metaTraderLogo.url },
  { name: "TradingView", Icon: SiTradingview },
  { name: "OpenAI", src: openAiLogo, monochrome: true },
  { name: "Claude", src: claudeLogo },
  { name: "Binance", Icon: SiBinance, color: "#F0B90B" },
  { name: "Gemini", src: geminiLogo },
  { name: "Grok", src: grokLogo, monochrome: true },
  { name: "DeepSeek", src: deepseekLogo },
];

const PRODUCTS: Array<{
  name: string;
  category: string;
  icon: typeof CandlestickChart;
  description: string;
  to: PublicRoute;
}> = [
  {
    name: "JX BOT", category: "MetaTrader 5", icon: Bot,
    description: "Gold XAUUSD M30 automation for MetaTrader 5. IP-verified access, source-free setup files and account reports. Active paid plan, max 2 IPs.",
    to: "/jx-bot",
  },
  {
    name: "JENVU TERMINAL",
    category: "Charts",
    icon: CandlestickChart,
    description: "See the market clearly. Live candles, rule-based analysis and conversation AI on one trading desk with Expos.",
    to: "/dashboard/terminal",
  },
  {
    name: "NEWS TRADING",
    category: "Calendar",
    icon: Newspaper,
    description: "Know what is coming before the headline. US economic releases and historical Gold reaction in one place.",
    to: "/dashboard/news",
  },
  {
    name: "SCAM CHECK",
    category: "Research",
    icon: ShieldCheck,
    description: "Investigate websites and companies with live public sources, AI review and clear next steps not a false promise.",
    to: "/scam-check",
  },
  {
    name: "API PLATFORM",
    category: "Developers",
    icon: Code2,
    description: "Bring reasoning, coding and conversational models into your own tools and products through Jenvu API.",
    to: "/platform",
  },
];

const SELF_SERVE = [
  "Access to supported Jenvu models",
  "One flat price per million tokens",
  "Revocable secret API keys",
  "Comprehensive documentation and guides",
];

const TEAM_SUPPORT = [
  "Help center and inbox support",
  "Sales help for higher volumes",
  "Usage and spend visibility",
  "Clear plan and key allowances",
];

function Hero() {
  return (
    <section className="relative" aria-labelledby="hero-title">
      <div className="relative mx-auto max-w-[1232px] px-6 pt-11">
        <p className="text-sm font-medium text-foreground">Scale faster</p>
        <h1 className="home-frontier-title mt-3 max-w-xl font-normal leading-[1.22] tracking-[-0.045em] sm:text-[36px]" id="hero-title">
          <span className="whitespace-nowrap">Frontier AI models</span>
          <br />
          <span className="whitespace-nowrap sm:hidden">for all you trade.</span>
          <span className="hidden whitespace-nowrap sm:inline">for everything you trade.</span>
        </h1>
        <div className={`relative mt-5 border-t ${NOTCH}`} data-testid="hero-divider">
          <HeroWave />
          <div className={`relative mt-44 border-t pt-4 sm:mt-52 md:mt-56 ${NOTCH}`} data-testid="hero-copy-divider">
            <div className="md:flex md:items-start md:justify-between md:gap-8">
              <div>
                <p className="home-frontier-copy -ml-2 max-w-[508px] tracking-[-0.025em] sm:text-xl sm:leading-9">
                  <span className="box-decoration-clone bg-background px-2 py-1">
                    <span className="sm:hidden"><span className="home-copy-line">Reasoning, code, signals and risk.</span><span className="home-copy-line">Precision market intelligence.</span></span>
                    <span className="hidden sm:inline"><span className="home-copy-line">Reasoning, code, signals, execution, and risk.</span>{" "}<span className="home-copy-line">Tuned for precision market intelligence.</span></span>
                  </span>
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <InternalActionLink to="/platform" variant="primary">Get API Access</InternalActionLink>
                  <InternalActionLink to="/docs" showArrow={false}>View Documentation</InternalActionLink>
                </div>
              </div>
              <Link className="mt-8 flex w-fit shrink-0 items-center whitespace-nowrap border bg-card/80 text-[13px] md:mt-0" to="/models">
                <span className="px-2 py-2"><span className="bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">NEW</span></span>
                <span className="border-l px-3 py-2 font-medium">Meet Jenvu AI</span>
                <span className="border-l px-3 py-2 text-muted-foreground">Our supported models ›</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-24 max-w-[1232px] px-6 sm:mt-28">
        <ul aria-label="Platforms and AI models" className="grid grid-cols-2 overflow-hidden bg-background sm:grid-cols-4 lg:grid-cols-8">
          {MODEL_LOGOS.map((logo) => (
            <li className="relative flex h-[72px] items-center justify-center gap-2 before:absolute before:-left-px before:top-1/2 before:h-8 before:w-px before:-translate-y-1/2 before:bg-border" data-testid="model-logo" key={logo.name}>
              {logo.Icon ? (
                <logo.Icon className="size-6 shrink-0" style={logo.color ? { color: logo.color } : undefined} />
              ) : (
                <img alt="" className={`size-6 shrink-0 object-contain ${logo.monochrome ? "dark:invert" : ""}`} height={24} loading="lazy" src={logo.src} width={24} />
              )}
              <span className="whitespace-nowrap text-[14px] font-semibold tracking-[-0.02em] text-foreground">{logo.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Products() {
  return (
    <Reveal>
      <section className="mx-auto mt-28 max-w-[1232px] px-6 sm:mt-36" aria-labelledby="products-title">
        <SectionLabel icon={<Globe2 className="size-2.5" />}>Jenvu, everywhere</SectionLabel>
        <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="products-title">Market intelligence. For every kind of work.</h2>
        <div className={`relative mt-4 grid border-l border-t bg-card sm:grid-cols-2 lg:grid-cols-5 ${NOTCH}`}>
          {PRODUCTS.map((product) => {
            const Icon = product.icon;
            return (
              <article className="group relative flex min-h-[232px] flex-col border-b border-r p-6 transition-colors duration-300 hover:bg-secondary/45" key={product.name}>
                <span className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-primary transition-transform duration-500 group-hover:scale-x-100" />
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-4 items-center justify-center bg-primary text-primary-foreground"><Icon className="size-3" /></span>
                  <h3 className="text-sm font-semibold tracking-[0.04em]">{product.name}</h3>
                  <span className="border-l pl-3 text-sm font-normal text-muted-foreground">{product.category}</span>
                </div>
                <p className="mt-5 text-sm leading-6 text-muted-foreground">{product.description}</p>
                <InternalActionLink className="mt-auto self-start" to={product.to}>Learn more</InternalActionLink>
              </article>
            );
          })}
        </div>
      </section>
    </Reveal>
  );
}

const newsDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const articleArtwork = [
  <RibbonArtwork key="ribbon" />,
  <PartnerArtwork key="partner" />,
  <BiosecurityArtwork key="grid" />,
  <ColossusArtwork key="colossus" />,
];

function LatestNews({ articles }: { articles: HomeArticle[] }) {
  if (articles.length === 0) return null;
  return (
    <Reveal>
      <section className="mx-auto mt-28 max-w-[1232px] px-6 sm:mt-36" aria-labelledby="news-title">
        <SectionLabel icon={<Rss className="size-2.5" />}>Latest news</SectionLabel>
        <div className="mt-2 flex items-center justify-between gap-5">
          <h2 className="text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="news-title">From the Jenvu desk.</h2>
          <InternalActionLink to="/insights" showArrow={false} variant="outline">All posts ›</InternalActionLink>
        </div>
        <div className={`relative mt-4 grid border-l border-t md:grid-cols-2 ${NOTCH}`}>
          {articles.slice(0, 3).map((article, index) => (
            <Link
              key={article.id}
              to="/insights/$slug"
              params={{ slug: article.slug }}
              className={`group relative min-h-[232px] overflow-hidden border-b border-r focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-foreground ${index === 0 ? "bg-feature text-feature-foreground md:col-span-2" : "bg-card"}`}
            >
              {articleArtwork[index % articleArtwork.length]}
              <div className="relative z-10 flex min-h-[232px] flex-col p-6">
                <p className={`text-[13px] ${index === 0 ? "text-feature-foreground" : "text-muted-foreground"}`}>
                  {article.category ?? "Insights"} <span className="mx-2 border-l pl-2">{newsDate(article.published_at)}</span>
                </p>
                <h3 className="mt-4 max-w-md text-xl font-medium leading-7 tracking-[-0.025em]">{shortTitle(article.title, 12)}</h3>
                <span className="mt-auto inline-flex items-center gap-1.5 self-start text-[13px] font-medium">Read post <span aria-hidden>›</span></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </Reveal>
  );
}

function WorkspaceFacts() {
  const stats = [
    { value: String(DISPLAY_MODEL_CATALOG.length), label: "Models available on Jenvu" },
    { value: `$${PRICE_PER_MILLION.toFixed(2)}`, label: "Per 1M input or output" },
    { value: "30M", label: "Default Terminal timeframe" },
  ];
  return (
    <Reveal>
      <section className="mx-auto mt-28 max-w-[1232px] px-6 sm:mt-36" aria-labelledby="workspace-title">
        <SectionLabel icon={<Cpu className="size-2.5" />}>One connected workspace</SectionLabel>
        <div className="mt-2 flex items-center justify-between gap-5">
          <h2 className="text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="workspace-title">Trading context and models at one desk.</h2>
          <InternalActionLink className="hidden sm:inline-flex" to="/models" variant="outline">Explore models</InternalActionLink>
        </div>
        <div className={`relative mt-4 grid grid-cols-3 overflow-hidden border-l border-t bg-card lg:grid-cols-[2fr_repeat(3,1fr)] ${NOTCH}`}>
          <ColossusArtwork />
          <article className="relative z-10 col-span-3 flex min-h-[232px] flex-col border-b border-r p-6 lg:col-span-1">
            <h3 className="text-sm font-semibold tracking-[0.04em]">CLAUDE OPUS 5.5</h3>
            <p className="mt-5 max-w-[400px] text-sm leading-6 text-muted-foreground">Anthropic's best model and the Chat default, built for the analysis and{"\u00a0"}reasoning for better result.</p>
            <InternalActionLink className="mt-auto self-start" to="/platform" variant="primary">Build with Jenvu</InternalActionLink>
          </article>
          {stats.map((stat) => (
            <div className="relative z-10 min-h-[132px] border-b border-r p-4 sm:p-6 md:min-h-[168px] lg:min-h-[232px]" key={stat.label}>
              <p className="text-2xl font-medium tracking-[-0.04em]">{stat.value}</p>
              <p className="mt-2 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>
    </Reveal>
  );
}

function Organization() {
  return (
    <Reveal>
      <section className="mx-auto mt-28 max-w-[1232px] px-6 sm:mt-36" aria-labelledby="organization-title">
        <SectionLabel icon={<Building2 className="size-2.5" />}>Workspace &amp; developers</SectionLabel>
        <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="organization-title">Jenvu for your organization.</h2>
        <div className={`relative mt-4 grid border-l border-t md:grid-cols-2 ${NOTCH}`}>
          <article className="group relative min-h-[232px] overflow-hidden border-b border-r bg-card p-6">
            <OrbitArtwork />
            <div className="relative z-10 flex min-h-[184px] flex-col">
              <h3 className="text-xl font-medium">About Jenvu</h3>
              <p className="mt-4 max-w-[340px] text-sm leading-6 text-muted-foreground">Terminal, chart AI, News and API, with your account and plan in one place.</p>
              <InternalActionLink className="mt-auto self-start" to="/about" showArrow={false}>Explore About</InternalActionLink>
            </div>
          </article>
          <article className="group relative min-h-[232px] overflow-hidden border-b border-r bg-feature p-6 text-feature-foreground">
            <FunnelArtwork />
            <div className="relative z-10 flex min-h-[184px] flex-col">
              <h3 className="text-xl font-medium">API Platform</h3>
              <p className="mt-4 max-w-[360px] text-sm leading-6 text-feature-foreground lg:max-w-[300px]">Bring reasoning, coding and conversational models into your own tools and products.</p>
              <InternalActionLink className="mt-auto self-start" to="/platform" showArrow={false}>Explore the API</InternalActionLink>
            </div>
          </article>
        </div>
      </section>
    </Reveal>
  );
}

function GettingStarted() {
  const { user } = useAuthUser();
  return (
    <Reveal>
      <section className="mx-auto my-28 max-w-[1232px] px-6 sm:my-36" aria-labelledby="started-title">
        <SectionLabel icon={<Bot className="size-2.5" />}>Start your desk</SectionLabel>
        <h2 className="mt-2 text-[28px] font-normal tracking-[-0.045em] sm:text-[32px]" id="started-title">Choose how to get started.</h2>
        <div className={`relative mt-5 grid gap-6 border-t py-5 md:grid-cols-2 md:gap-16 ${NOTCH}`}>
          <div>
            <h3 className="text-xl font-normal tracking-[-0.025em]">Build on your own with the Jenvu API.</h3>
            <InternalActionLink className="mt-5" to={user ? "/dashboard/api" : "/auth"} variant="primary">{user ? "Get API access" : "Sign in"}</InternalActionLink>
          </div>
          <div><p className="mb-4 text-sm text-muted-foreground">Launch your AI-powered trading tool with:</p><CheckList items={SELF_SERVE} /></div>
        </div>
        <div className={`relative mt-16 grid gap-6 border-t py-5 md:grid-cols-2 md:gap-16 ${NOTCH}`}>
          <div>
            <h3 className="text-xl font-normal tracking-[-0.025em]">Get extra support for your team.</h3>
            <InternalActionLink className="mt-5" to="/contact">Contact sales</InternalActionLink>
          </div>
          <div><p className="mb-4 text-sm text-muted-foreground">For teams that need more than self-serve:</p><CheckList items={TEAM_SUPPORT} /></div>
        </div>
      </section>
    </Reveal>
  );
}

export function SourceHome({ articles }: { articles: HomeArticle[] }) {
  return (
    <SitePage>
      <Hero />
      <Products />
      <section className="mx-auto mt-28 max-w-[1232px] px-6" aria-labelledby="home-bot-title"><SectionLabel icon={<Bot className="size-2.5"/>}>JX Bot · MetaTrader 5</SectionLabel><div className={`relative mt-5 grid border-l border-t md:grid-cols-2 ${NOTCH}`}><article className="border-b border-r bg-card p-8"><JxFace className="size-14"/><h2 id="home-bot-title" className="mt-5 text-3xl font-normal">Your Gold M30 workspace.</h2><p className="mt-4 text-sm leading-7">Gold XAUUSD M30 automation on MT5 with IP-verified access and a private compiled engine. Setup files and account reports stay in one place. Broker prices and fills can differ.</p><InternalActionLink className="mt-6" to="/jx-bot">See JX Bot</InternalActionLink></article><article className="border-b border-r bg-card p-8"><CheckList items={["Included with the active paid plan · No extra Bot price","Maximum 2 IPs per user · One MT5 account per IP","Only MyIP and InpMagic settings","Source-free setup preset and PDF guide","Bot Usage reports · Balance, equity, floating P/L and ON/OFF status"]}/><p className="mt-6 text-xs leading-6 text-muted-foreground">Compiled M30 customer release awaits MetaEditor and demo verification. No profit guarantee.</p></article></div></section>
      <LatestNews articles={articles} />
      <WorkspaceFacts />
      <Organization />
      <GettingStarted />
    </SitePage>
  );
}
