import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight, Bot, Braces, CalendarDays, ChartCandlestick, Check, Clock, Code2, FileText, Globe, Layers, LockKeyhole, MessageCircle, Monitor, Search, ShieldCheck, Users, Wallet, Zap } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { useAuthUser } from "@/hooks/useAuthUser";
import ProductPreview, { type ProductId } from "./ProductPreview";
import { PUBLIC_API_MODEL_IDS } from "@/lib/public-api-models";
import JenvuMark from "@/components/JenvuMark";
import { TerminalLogo, NewsLogo, PlatformLogo } from "@/components/brand/ProductLogos";
import { FieldWave } from "@/components/site/dotted-graphics";
import { NOTCH } from "@/components/site/page-primitives";

function ShieldMark({ className = "" }: { className?: string }) {
  return <ShieldCheck className={className} strokeWidth={1.5} aria-hidden="true" />;
}

const productMarks = { terminal: TerminalLogo, bot: ShieldMark, news: NewsLogo, api: PlatformLogo };

const products = [
  { id: "terminal", title: "Terminal", icon: ChartCandlestick, intro: "See the market clearly. Live candles, rule-based analysis and conversational AI on one trading desk.", points: ["Gold, Bitcoin and EUR/USD, with multiple timeframes", "Structure, liquidity sweeps, zones and fair value gaps", "Ask about the chart; get answers grounded in its analysis"], href: "https://dash.jenvu.com/terminal", cta: "Open Terminal" },
  { id: "news", title: "News Trading", icon: CalendarDays, intro: "Know what is coming before the headline. US economic releases and historical Gold reaction context in one place.", points: ["Countdown to the next US high-impact release", "Actual, forecast and previous numbers, with beat-or-miss context", "Free on every plan; past reactions never guarantee the next move"], href: "https://dash.jenvu.com/news", cta: "Open News Trading" },
  { id: "api", title: "Platform & API", icon: Braces, intro: "Build with the models you need. One API key, a familiar request format and usage you can follow.", points: [`${PUBLIC_API_MODEL_IDS.length} models, including Claude, Gemini, OpenAI and DeepSeek`, "OpenAI-compatible requests and streaming responses", "Manage keys, tokens and monthly credit in your dashboard"], href: "https://jenvu.com/platform", cta: "Explore the API" },
] satisfies { id: ProductId; title: string; icon: typeof Bot; intro: string; points: string[]; href: string; cta: string }[];

const features = [
  [Activity,"Live market charts","Follow Gold, Bitcoin and EUR/USD candles."], [Layers,"Rule-based analysis","Seven engines with fixed, repeatable rules."], [Search,"Liquidity sweeps","Confirmed reclaims on closed candles."],
  [ChartCandlestick,"Structure and zones","BOS, CHoCH, demand, supply and FVGs."], [MessageCircle,"Conversational AI","Ask about the market in plain language."], [ShieldCheck,"Scam checks","Websites, payments, brokers and sellers."],
  [Users,"Daily scam report","Public counts of checks and scams found."], [CalendarDays,"Economic release context","US events, countdowns and past reactions."], [Braces,"Top model families","Reasoning and coding models behind one API."],
  [Code2,"Streaming responses","Receive model output as it arrives."], [Clock,"Session tools","London and New York windows on the chart."], [Monitor,"Web and desktop","Open the Terminal or download Jenvu."],
  [LockKeyhole,"API key controls","Create, rotate and delete your own keys."], [Wallet,"Usage and credit","Follow token use and spending in your account."], [Globe,"Browser extension","Bring Jenvu into your chart workflow."],
  [FileText,"Guides and documentation","Product walkthroughs and API examples."], [Bot,"Assistant connections","Connect tools to your own account's data."], [Zap,"One workspace","Terminal, news, scam checks and models together."],
] as const;

export default function ProductsPage() {
  const { user } = useAuthUser();
  const [active, setActive] = useState<ProductId>("terminal");
  const rows = useRef(new Map<ProductId, HTMLElement>());
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const target = Math.min(window.innerHeight * .3, 280);
      let closest: ProductId = 'terminal';
      let distance = Infinity;
      rows.current.forEach((row, id) => {
        const rect = row.getBoundingClientRect();
        const next = rect.top <= target && rect.bottom > target ? 0 : Math.min(Math.abs(rect.top - target), Math.abs(rect.bottom - target));
        if (next < distance) { distance = next; closest = id; }
      });
      setActive(closest);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);
  return <div className="products-page site-public min-h-dvh bg-background text-foreground">
    <SiteHeader/>
    <main className="site-edge">
      <section className="relative border-b" aria-labelledby="products-page-title">
        <div className="relative mx-auto max-w-[1232px] px-6 pb-16 pt-11">
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><JenvuMark className="h-5 w-5"/><span>Jenvu Products</span><span aria-hidden>│</span><span>Web, desktop and browser</span></div>
          <h1 id="products-page-title" className="mt-3 max-w-2xl text-[32px] font-normal leading-[1.22] tracking-[-0.045em] sm:text-[36px]">Jenvu products.<br/>One trading workspace.</h1>
          <div className={`relative mt-5 border-t ${NOTCH}`}>
            <FieldWave />
            <div className={`relative mt-48 border-t pt-4 sm:mt-56 ${NOTCH}`}>
              <p className="-ml-2 max-w-[650px] text-lg leading-9 tracking-[-0.025em] text-muted-foreground sm:text-xl sm:leading-9"><span className="box-decoration-clone bg-background px-2 py-1">Analyze, automate, follow the news, and build. Terminal, News Trading and top AI models — together.</span></p>
              <div className="products-actions !mt-4 !justify-start"><Button asChild className="rounded-none" size="lg"><a href="https://dash.jenvu.com/terminal">Try Jenvu Terminal<ArrowRight/></a></Button><Button asChild variant="secondary" size="lg" className="rounded-none"><Link to="/pricing">View pricing</Link></Button></div>
            </div>
          </div>
        </div>
      </section>

      <section className="products-showcase" aria-label="Jenvu products">
        <div className="products-sticky-preview"><ProductPreview/><p className="mt-3 text-center text-xs text-muted-foreground">Illustrative product preview</p></div>
        <div className="products-mobile-tabs" role="tablist" aria-label="Products">{products.map(p => <Button key={p.id} role="tab" aria-selected={active === p.id} variant="ghost" onClick={() => {setActive(p.id); rows.current.get(p.id)?.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block:'start'});}}>{p.title}</Button>)}</div>
        <div className="products-copy-list">{products.map(p => <section key={p.id} data-product={p.id} ref={el => { if(el) rows.current.set(p.id,el); else rows.current.delete(p.id); }} className={`products-copy ${active === p.id ? 'is-active' : ''}`}>
          <h2>{(() => { const Mark = productMarks[p.id]; return <Mark className="size-8 shrink-0"/>; })()}{p.title}</h2><p className="products-intro">{p.intro}</p>
          <ul>{p.points.map(point => <li key={point}><Check size={15}/><span>{point}</span></li>)}</ul>
          <Button asChild variant="secondary" className="mt-7 rounded-full px-6"><a href={p.href}>{p.cta}<ArrowRight/></a></Button>
        </section>)}</div>
      </section>

      <section className="products-section"><h2>And much more</h2><p className="mt-4 text-base">The tools behind your trading workspace — from market analysis to your next app.</p><div className="products-feature-grid">{features.map(([Icon,title,text]) => <div key={title} className="flex items-start gap-4"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground"/><div><h3 className="text-base font-medium">{title}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p></div></div>)}</div></section>

      <section className="products-section products-start"><h2>Get started</h2><p className="mx-auto mt-4 max-w-xl text-base leading-relaxed">Jenvu is invite-only. Existing members sign in; new Founding Program applications are currently closed.</p><div className="products-start-grid">{[['01','Sign in to access','Existing members sign in with Google or email. New Founding applications are closed.'],['02','Pick your tools','Open Terminal, explore News Trading, check a scam or create an API key.'],['03','Make it your workspace','Follow your usage, review your analysis and manage your own risk.']].map(([n,title,text]) => <div key={n} className="products-step"><span className="text-sm text-muted-foreground">{n}</span><h3 className="mt-4 text-xl">{title}</h3><p className="mt-3 text-sm leading-relaxed">{text}</p></div>)}</div><div className="products-actions"><Button asChild size="lg" className="rounded-full"><a href={user ? "https://dash.jenvu.com/overview" : "https://auth.jenvu.com/sign-in"}>{user ? "Open dashboard" : "Sign in"}<ArrowRight/></a></Button><Button asChild size="lg" variant="secondary" className="rounded-full"><Link to="/pricing">Compare plans</Link></Button></div></section>

      <section className="products-section products-developer"><div><h2>Building on Jenvu?</h2><p className="mt-4 max-w-xl text-sm leading-relaxed">Access the models in our API with one key. A familiar request format, streaming replies, and clear usage in your dashboard.</p></div><div className="flex flex-wrap gap-3"><Button asChild size="lg" className="rounded-full"><a href="https://dash.jenvu.com/api">Get API key<ArrowRight/></a></Button><Button asChild size="lg" variant="outline" className="rounded-full"><Link to="/docs">Read docs</Link></Button></div></section>
    </main><SiteFooter/>
  </div>;
}