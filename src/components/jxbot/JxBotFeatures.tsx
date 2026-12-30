import { Check, ArrowUpRight, ShieldCheck, Clock3, Monitor } from "lucide-react";
import * as React from "react";

/* JX Bot feature cards ("Works inside MetaTrader 5" + 3 more) — shared by /jx-bot and the homepage. */

/** JX Bot mascot: round face with two slanted, blinking eyes. */
export function JxFace({ className = "", eyes = "bg-background" }: { className?: string; eyes?: string }) {
  return (
    <span className={`relative inline-block rounded-full ${/(^| )bg-/.test(className) ? "" : "bg-foreground"} ${className}`} aria-hidden>
      <span className={`jx-eye absolute left-[24%] top-[14%] h-[30%] w-[17%] rotate-[28deg] rounded-full ${eyes}`} />
      <span className={`jx-eye absolute left-[56%] top-[20%] h-[30%] w-[17%] rotate-[28deg] rounded-full ${eyes}`} />
    </span>
  );
}

function Card({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <article className="jx-feature-card">
      <div className="jx-feature-copy">
        <h3>{title}</h3>
        <p>{text}</p>
      </div>
      <div className="jx-feature-visual">{children}</div>
    </article>
  );
}

function WindowBar({ title }: { title: string }) {
  return (
    <div className="jx-window-bar">
      <div className="jx-window-dots" aria-hidden="true"><i /><i /><i /></div>
      <span>{title}</span><Monitor size={13} />
    </div>
  );
}

function CheckRow({ children }: { children: React.ReactNode }) {
  return <div className="jx-check-row"><span className="jx-check-icon"><Check size={12} strokeWidth={3} /></span><span>{children}</span><span className="jx-row-line" /></div>;
}

function WorksCard() {
  return (
    <Card title="Works inside MetaTrader 5" text="Register up to 2 PC or VPS IPs per active paid account. Each IP links to one MT5 account; the bot checks your IP and plan before trading.">
      <div className="jx-note"><JxFace className="size-5" /><div><div className="jx-note-byline">JX Bot <span>Just now</span></div><p>IP verified. Your MetaTrader workspace is ready.</p></div></div>
      <div className="jx-preview-window">
        <WindowBar title="MetaTrader 5" />
        <div className="jx-preview-heading"><span>Account connection</span><span className="jx-status-pill"><ShieldCheck size={12} /> Verified</span></div>
        <div className="jx-check-list"><CheckRow>Registered IP</CheckRow><CheckRow>MT5 account linked</CheckRow><CheckRow>Plan matched</CheckRow><CheckRow>XAUUSD · M30</CheckRow></div>
      </div>
    </Card>
  );
}

function CandlesCard() {
  return (
    <Card title="Built for Gold M30" text="A focused XAUUSD M30 workspace for MetaTrader 5. The compiled engine keeps its trading logic private; your setup exposes only MyIP and InpMagic.">
      <div className="jx-scanner-stage"><div className="jx-preview-window">
        <WindowBar title="Gold M30 workspace" />
        <div className="jx-preview-heading"><span>XAUUSD <small>M30</small></span><span className="jx-status-pill"><ShieldCheck size={12} /> MT5 ready</span></div>
        <svg className="jx-candle-chart" viewBox="0 0 420 125" role="img" aria-label="Illustrative Gold M30 workspace">
          {[25,55,85,115].map(y => <path key={y} d={`M0 ${y} H420`} className="jx-chart-grid" />)}
          {[82,94,72,78,55,64,40,49,28,35,18].map((y,i) => <g key={i} className={i % 3 === 1 ? 'jx-candle-down' : 'jx-candle-up'}><path d={`M${20+i*37} ${y-15} v48`} /><rect x={13+i*37} y={y} width="14" height={i%3===1 ? 19 : 25} rx="2" /></g>)}
          <path className="jx-chart-scan" d="M385 0 V125" />
        </svg>
        <div className="jx-scanner-footer"><span><Check size={13} /> Gold M30</span><span><Check size={13} /> Compiled engine</span></div>
      </div></div>
    </Card>
  );
}

function StopCard() {
  return (
    <Card title="Account reports in one place" text="See balance, equity, daily profit or loss, open trades and floating P/L in Bot Usage. These are broker-reported figures, not a profit promise.">
      <div className="jx-target-stage">
        <div className="jx-target-bubble">Reports connected <Check size={14} /></div>
        <div className="jx-guard-caption"><ShieldCheck size={15} /> Your account stays visible</div>
        <div className="jx-target-panel"><div className="jx-preview-heading"><span>Bot Usage</span><span className="jx-status-pill">Live reports</span></div><div className="jx-target-progress"><span /></div><div className="jx-target-bottom"><div><strong>Balance and equity</strong><p>Updated by your MT5 bot</p></div><ShieldCheck size={27} /></div></div>
        <div className="jx-guard-footer"><ShieldCheck size={13} /> Broker figures can differ</div>
      </div>
    </Card>
  );
}

function HoursCard() {
  return (
    <Card title="Simple, private setup" text="Use the preset and PDF, attach the verified release to a Gold M30 demo chart, and keep MT5 or your VPS running. No strategy settings or source code are exposed.">
      <div className="jx-preview-window jx-schedule-window"><WindowBar title="MT5 setup" /><div className="jx-preview-heading"><span><Clock3 size={14} /> Setup checklist</span><span className="jx-status-pill">Private by default</span></div>
        <div className="jx-session-row"><span className="jx-session-icon"><Clock3 size={15} /></span><div><strong>Gold M30</strong><p>One focused market</p></div><span className="jx-session-tag">Ready</span></div>
        <div className="jx-session-row"><span className="jx-session-icon"><Clock3 size={15} /></span><div><strong>MyIP + InpMagic</strong><p>Only two MT5 inputs</p></div><span className="jx-session-tag">Set</span></div>
        <div className="jx-session-row"><span className="jx-session-icon"><Monitor size={15} /></span><div><strong>Preset + PDF</strong><p>Source-free setup files</p></div><span className="jx-session-tag">Included</span></div>
        <div className="jx-schedule-footer">Internal rules stay private <ArrowUpRight size={13} /></div>
      </div>
    </Card>
  );
}

export function JxBotFeatures() {
  return (
    <section className="jx-features px-5 py-14" aria-labelledby="jx-features-title">
      <h2 id="jx-features-title" className="text-center text-[30px] font-medium text-foreground md:text-[36px]">Everything you want in a trading bot</h2>
      <p className="mx-auto mt-4 max-w-[650px] text-center text-[17px] leading-relaxed text-foreground md:text-[18px]">
        Set up your Gold M30 workspace with up to 2 IPs. Each IP works with one MT5 account.
        Your dashboard shows account reports and the ON/OFF log. Preview panels below are illustrative.
      </p>
      <div className="mx-auto mt-12 grid max-w-[1200px] gap-6 md:grid-cols-2 md:gap-8">
        <WorksCard />
        <CandlesCard />
        <StopCard />
        <HoursCard />
      </div>
    </section>
  );
}
