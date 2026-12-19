import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, CandlestickChart, Check, Code2, Globe2, MessageSquare, ShieldCheck } from "lucide-react";
import desk from "@/assets/home/trading-desk.asset.json";
import trader from "@/assets/home/trader-workspace.asset.json";

const MARKETS = ["Gold", "Bitcoin", "EUR/USD"] as const;
const STEPS = [
  ["Open the Terminal", "Sign in to your Jenvu account and open your trading workspace in the browser."],
  ["Pick your market", "Choose Gold, Bitcoin or EUR/USD, then select the timeframe you want to study."],
  ["Read the structure", "Review High / Low turns, Price Action and Liquidity Sweep confirmation on your chart."],
  ["Plan your next move", "Use Entry and SL as analysis references. Make your own decisions and manage your risk."],
];

/** Static illustration, never live prices or a broker execution interface. */
function ChartPreview({ market }: { market: string }) {
  return <div className="tn-chart" aria-label={`${market} illustrative chart`}>
    <div className="tn-chart-top"><span><CandlestickChart size={17} /> {market}</span><span>30M · Preview</span></div>
    <svg viewBox="0 0 560 220" role="img" aria-label="Illustrative candlestick structure, not live prices">
      {[40, 80, 120, 160, 200].map(y => <line key={y} x1="0" x2="560" y1={y} y2={y} stroke="var(--border)" />)}
      {Array.from({length: 27}, (_, i) => {
        const y = 130 - Math.sin(i * .34) * 45 - i * 1.7;
        const up = i % 4 !== 0;
        return <g key={i} className={up ? 'tn-candle-up' : 'tn-candle-down'}><line x1={i*20+10} x2={i*20+10} y1={y-17} y2={y+24} /><rect x={i*20+5} y={y} width="10" height={up ? 15 : 21} rx="1" /></g>;
      })}
      <path d="M10 153 L90 98 L190 173 L290 72 L370 132 L510 44" fill="none" stroke="var(--muted-foreground)" strokeWidth="1" strokeDasharray="4 5" />
      <text x="176" y="198" fill="var(--foreground)" fontSize="12">LL</text><text x="492" y="27" fill="var(--foreground)" fontSize="12">HH</text>
    </svg>
    <div className="tn-chart-bottom"><span><Check size={14} /> Structure first</span><span>Illustrative preview</span></div>
  </div>;
}

export function TradingHomeHero() {
  return <section className="tn-hero">
    <h1 aria-label="Market intelligence that always moves with you">
      <span className="tn-headline-line">Market intelligence <img src={desk.url} alt="Sunlit desk with a trading chart" width={1792} height={1008} fetchPriority="high" /></span>
      <span className="tn-headline-line">that <span className="tn-orb" aria-hidden="true"><CandlestickChart /></span> <span className="tn-word-pill">always <span aria-hidden="true"><ArrowUpRight /></span></span></span>
      <span className="tn-headline-line">moves with you.</span>
    </h1>
    <p>Live charts. Clear market structure. AI at your side.<br className="hidden sm:block" /> A trading workspace built around the way you think.</p>
    <div className="tn-actions"><Link to="/dashboard/terminal" className="tn-action bg-foreground">Open Terminal <ArrowRight size={17} /></Link><Link to="/pricing" className="tn-action tn-action-secondary">Explore plans</Link></div>
  </section>;
}

export function TradingHomeFeatures() {
  const [market, setMarket] = useState<string>("Gold");
  return <section className="tn-section" aria-labelledby="tn-different">
    <div className="tn-section-heading"><h2 id="tn-different">Trading done differently.</h2><p>Less noise. More clarity. Your markets, all in one place.</p></div>
    <div className="tn-bento">
      <article className="tn-photo-card">
        <img src={trader.url} alt="Illustrative trader studying charts at a sunlit workspace" width={1104} height={1472} loading="lazy" />
        <div><span className="tn-eyebrow">YOUR TRADING WORKSPACE</span><h3>See the bigger<br />market picture.</h3><p>Follow the structure, study the setup and keep your next decision in perspective.</p><Link to="/dashboard/terminal" className="tn-photo-link">Explore Terminal <ArrowUpRight size={20} /></Link></div>
      </article>
      <article className="tn-card tn-market-card"><h3>Pick a pair. Make it yours.</h3><p>From Gold to Bitcoin and EUR/USD, find your market and the timeframe that fits your analysis.</p>
        <div className="tn-market-buttons" aria-label="Illustrative market preview">{MARKETS.map(m => <button key={m} type="button" aria-pressed={market === m} onClick={() => setMarket(m)}>{m}</button>)}</div><ChartPreview market={market} />
      </article>
      <article className="tn-card tn-ai-card"><h3>A fresh perspective.<br />Right at your desk.</h3><p>Ask Jenvu about the platform, or use Chat to explore ideas, read screenshots and work on trading scripts.</p><div className="tn-chat-demo"><span><MessageSquare size={18} /> Jenvu AI · Example</span><div>What should I look for after a liquidity sweep?</div><p>Look for a reclaim and clear confirmation. A sweep alone is not a guarantee of reversal.</p></div><Link to="/platform" className="tn-text-link">Explore Jenvu AI <ArrowRight size={16} /></Link></article>
    </div>
    <div className="tn-benefits">
      <article className="tn-card"><ShieldCheck className="tn-feature-icon" /><h3>Structure. Not guesswork.</h3><p>Read confirmed Price Action and Sweep evidence alongside High / Low turns. Keep Entry and Candle-2 SL in view.</p><div className="tn-tag-row"><span>Price Action</span><span>Liquidity Sweep</span><span>High / Low</span></div></article>
      <article className="tn-card"><Globe2 className="tn-feature-icon" /><h3>Your market context, connected.</h3><p>Bring charts, economic news and AI into your routine. News pair access and daily Terminal time depend on your plan.</p><Link to="/pricing" className="tn-text-link">Find your plan <ArrowRight size={16} /></Link></article>
      <article className="tn-card"><Code2 className="tn-feature-icon" /><h3>Build on your own terms.</h3><p>Connect your scripts to the Jenvu API. One API key, a choice of models and a clear token-based price.</p><Link to="/docs" className="tn-text-link">Read API docs <ArrowRight size={16} /></Link></article>
    </div>
  </section>;
}

export function TradingHomeSteps() {
  return <section className="tn-section tn-steps"><div className="tn-section-heading"><h2>Getting started is simple.</h2><p>A clearer trading routine, in just a few steps.</p></div><div className="tn-step-grid">{STEPS.map(([title, body], i) => <article className="tn-card" key={title}><span className="tn-step-number">0{i+1}</span><h3>{title}</h3><p>{body}</p></article>)}</div><p className="tn-risk-note">Jenvu provides analysis tools, not automatic broker execution. Trading involves risk; no returns are guaranteed.</p></section>;
}

export function TradingHomeCta() {
  return <section className="tn-section tn-final"><div className="tn-final-inner"><span className="tn-eyebrow">LESS NOISE. MORE PERSPECTIVE.</span><h2>Your next move<br />starts with clarity.</h2><p>Make room for a smarter trading routine.</p><div className="tn-actions"><Link to="/dashboard/terminal" className="tn-action bg-foreground">Open Terminal <ArrowRight size={18} /></Link><Link to="/pricing" className="tn-action tn-action-secondary">Compare plans</Link></div></div></section>;
}