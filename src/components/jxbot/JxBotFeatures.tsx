import { Check, ArrowUpRight, ShieldCheck, Clock3, Monitor, CirclePause, TrendingUp } from "lucide-react";
import * as React from "react";

/* JX Bot feature cards ("Works inside MetaTrader 5" + 3 more) — shared by /jx-bot and the homepage. */

/** JX Bot mascot: round face with two slanted, blinking eyes. */
export type JxFaceMotion = "roam" | "look" | "nod" | "tilt" | "bounce";
export function JxFace({ className = "", eyes = "bg-background", motion }: { className?: string; eyes?: string; motion?: JxFaceMotion }) {
  return (
    <span className={`relative inline-block shrink-0 rounded-full ${motion ? `jx-face-${motion}` : ""} ${/(^| )bg-/.test(className) ? "" : "bg-foreground"} ${className}`} aria-hidden>
      <span className={`jx-eye absolute left-[38%] top-[14%] h-[30%] w-[17%] rotate-[28deg] rounded-full ${eyes}`} />
      <span className={`jx-eye absolute left-[68%] top-[20%] h-[30%] w-[17%] rotate-[28deg] rounded-full ${eyes}`} />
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
    <Card title="Works inside MetaTrader 5" text="Add your PC or RDP's IP once. The bot checks it with Jenvu on start and trades only while the IP and your plan match.">
      <div className="jx-note"><JxFace className="size-5" motion="tilt" /><div><div className="jx-note-byline">JX Bot <span>Just now</span></div><p>IP verified. Your MetaTrader workspace is ready.</p></div></div>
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
    <Card title="Checks every candle" text="It receives Gold M30 Terminal entries; the updated receiver uses broker prices for SL and RR trailing. The strategy stays on Jenvu; your broker credentials stay in MT5.">
      <div className="jx-scanner-stage"><div className="jx-preview-window">
        <WindowBar title="Candle scanner" />
        <div className="jx-preview-heading"><span>XAUUSD <small>M30</small></span><span className="jx-status-pill"><TrendingUp size={12} /> Terminal receiver</span></div>
        <svg className="jx-candle-chart" viewBox="0 0 420 125" role="img" aria-label="Illustrative Gold M30 receiver">
          {[25,55,85,115].map(y => <path key={y} d={`M0 ${y} H420`} className="jx-chart-grid" />)}
          {[82,94,72,78,55,64,40,49,28,35,18].map((y,i) => <g key={i} className={i % 3 === 1 ? 'jx-candle-down' : 'jx-candle-up'}><path d={`M${20+i*37} ${y-15} v48`} /><rect x={13+i*37} y={y} width="14" height={i%3===1 ? 19 : 25} rx="2" /></g>)}
          <path className="jx-chart-scan" d="M385 0 V125" />
        </svg>
        <div className="jx-scanner-footer"><span><Check size={13} /> Closed candle</span><span><Check size={13} /> Swing confirmation</span></div>
      </div></div>
    </Card>
  );
}

function StopCard() {
  return (
    <Card title="Your broker, your control" text="Ultra includes two registered IPs. Each IP links to one MT5 account. View balances, active trades and reported profit in Bot Usage.">
      <div className="jx-target-stage">
        <div className="jx-target-bubble">MT5 connected <Check size={14} /></div>
        <div className="jx-guard-caption"><ShieldCheck size={15} /> Your account stays in MT5</div>
        <div className="jx-target-panel"><div className="jx-preview-heading"><span>Licensed connection</span><span className="jx-status-pill">Ultra · 2 IPs</span></div><div className="jx-target-progress"><span /></div><div className="jx-target-bottom"><div><strong>Gold M30 ready</strong><p>Awaiting a fresh entry</p></div><CirclePause size={27} /></div></div>
        <div className="jx-guard-footer"><ShieldCheck size={13} /> No broker passwords on Jenvu</div>
      </div>
    </Card>
  );
}

function HoursCard() {
  return (
    <Card title="Trades at safe hours" text="Gold M30 only, with session and high-impact USD news entry pauses. Open trades retain broker SL and protection when connection drops.">
      <div className="jx-preview-window jx-schedule-window"><WindowBar title="Entry availability · PKT" /><div className="jx-preview-heading"><span><Clock3 size={14} /> Market availability</span><span className="jx-status-pill">Broker guard</span></div>
        <div className="jx-session-row"><span className="jx-session-icon"><Clock3 size={15} /></span><div><strong>Gold M30</strong><p>00:00–06:00 PKT pause</p></div><span className="jx-session-tag">Paused</span></div>
        <div className="jx-session-row"><span className="jx-session-icon"><Clock3 size={15} /></span><div><strong>Gold M30</strong><p>12:00–15:00 PKT pause</p></div><span className="jx-session-tag">Filtered</span></div>
        <div className="jx-session-row"><span className="jx-session-icon"><CirclePause size={15} /></span><div><strong>Server offline</strong><p>New entries · paused</p></div><span className="jx-session-tag">Off</span></div>
        <div className="jx-schedule-footer">MT5 must stay online <ArrowUpRight size={13} /></div>
      </div>
    </Card>
  );
}

export function JxBotFeatures() {
  return (
    <section className="jx-features px-5 py-14" aria-labelledby="jx-features-title">
      <h2 id="jx-features-title" className="text-center text-[30px] font-medium text-foreground md:text-[36px]">Everything you want in a trading bot</h2>
      <p className="mx-auto mt-4 max-w-[650px] text-center text-[17px] leading-relaxed text-foreground md:text-[18px]">
        Download the bot, add your IP and let it run. Each IP works with one MT5 account, and your dashboard shows every
        trade, reported profit & ON/OFF.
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

/** Original dashboard mark: black outline, white center; public pages use product artwork. */
export function JxDashboardMark(){return <svg className="jx-dashboard-mark" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#ffffff" stroke="#000000" strokeWidth="1.25"/><g className="jx-dashboard-eyes"><path d="M12 6.5l-1.5 5M18 7.5l-1.5 5" stroke="#000000" strokeWidth="2" strokeLinecap="round"/></g></svg>;}
