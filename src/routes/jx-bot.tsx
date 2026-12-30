import { createFileRoute } from '@tanstack/react-router';
import { Bot, CandlestickChart, Clock3, ShieldCheck } from 'lucide-react';
import { InternalActionLink } from '@/components/site/action-link';
import { CheckList, NOTCH, SectionLabel, SitePage, WaveHero } from '@/components/site/page-primitives';
import { StreamWave } from '@/components/site/dotted-graphics';
import { TERMINAL_PLANS } from '@/lib/funded-tiers';
const plan = TERMINAL_PLANS[0]!;
export const Route = createFileRoute('/jx-bot')({
  head: () => ({
    meta: [{title:'JX Bot — Gold M30 · Jenvu'}, {name:'description',content:'JX Bot for MetaTrader 5: Gold M30 High/Low, Price Action and Sweep rules, partial profit and step-up trailing. IP-verified access; demo testing required.'}, {property:'og:title',content:'JX Bot — Gold M30 · Jenvu'}, {property:'og:description',content:'Closed-candle Gold trading automation with partial profit, session and news pauses. No profit guarantee.'}, {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary'}],
    links:[{rel:'canonical',href:'https://jenvu.com/jx-bot'}],
  }),
  component: JxBotPage,
});
const features = [
  {Icon:CandlestickChart,title:'Gold. One timeframe.',items:['XAUUSD M30 only — broker Gold suffixes supported','Closed-candle High/Low, Price Action and Fresh Sweep','Initial stop at the confirming candle wick','ATR spike and large-body entry filters']},
  {Icon:Bot,title:'Partial profit. A moving stop.',items:['At 1R: request 70% partial close, 30% continues','Stop moves to entry at 1R; 2R locks 1R; 3R locks 2R','First armed stop touch stays closed; failed closes retry','Fresh opposite swing can exit before the stop']},
  {Icon:Clock3,title:'Wait for the right window.',items:['Pakistan time: no new entries 00:00–06:00 or 12:00–15:00','Two-hour weekly-opening wait, New York DST-aware','High-impact Gold news: 30 minutes before and after','Existing positions keep their stop and trailing protection']},
  {Icon:ShieldCheck,title:'Your account. Verified access.',items:['MyIP and Magic inputs with existing IP license validation','License and market status visible on the MT5 chart','One-minute account reports to your Jenvu account','Local protection continues if licensing is unavailable']},
];
function JxBotPage(){return <SitePage>
  <WaveHero label="JX Bot · MetaTrader 5" title={['Your Gold strategy.','On your MT5 desk.']} description="Gold M30 automation based on the Terminal’s High/Low, Price Action and Sweep rules. Clear entries, partial profit and step-up trailing, with your broker’s own candles." artwork={<StreamWave/>} actions={<><InternalActionLink to="/pricing" variant="primary">Included in the plan</InternalActionLink><InternalActionLink to="/contact">Bot setup help</InternalActionLink></>}/>
  <section className="mx-auto mt-28 max-w-[1232px] px-6" aria-labelledby="bot-rules"><SectionLabel icon={<Bot className="size-2.5"/>}>The trading rules</SectionLabel><h2 id="bot-rules" className="mt-3 text-[28px] font-normal">A focused Gold M30 engine.</h2><div className={`relative mt-5 grid border-l border-t md:grid-cols-2 ${NOTCH}`}>{features.map(({Icon,title,items})=><article key={title} className="border-b border-r bg-card p-7"><Icon className="size-5" aria-hidden/><h3 className="mb-6 mt-5 text-xl font-medium">{title}</h3><CheckList items={items}/></article>)}</div></section>
  <section className="mx-auto my-28 max-w-[1232px] px-6" aria-labelledby="bot-setup"><div className={`relative grid border-l border-t md:grid-cols-2 ${NOTCH}`}><article className="border-b border-r bg-card p-7"><h2 id="bot-setup" className="text-2xl font-normal">Prepare. Compile. Demo-test.</h2><p className="mt-4 text-sm leading-7">The new M30 EA source is a separate release candidate, not a verified live-trading binary. Compile it in MT5 MetaEditor, allow WebRequest to https://jenvu.com, register your IP and test on a demo account before using real funds. The existing H1 download has not been replaced.</p><p className="mt-4 text-sm leading-7">Broker candles, spreads, fills and lot steps differ from the Terminal feed. A 0.05-lot order may need a 0.03/0.02 split instead of exactly 0.035/0.015. Neither identical signal prices nor profits are guaranteed.</p></article><article className="border-b border-r bg-feature p-7 text-feature-foreground"><h3 className="text-2xl font-normal">Same plan. No extra Bot price.</h3><p className="mt-4 text-sm leading-7">Jenvu {plan.name}: ${plan.price} per 30-day month, with 24/7 Terminal access, every indicator, JX Bot and ${plan.credit} API credit. Existing account eligibility and license checks still apply.</p><div className="mt-6 flex flex-wrap gap-3"><InternalActionLink to="/pricing" variant="primary">View pricing</InternalActionLink><InternalActionLink to="/disclaimer">Trading risks</InternalActionLink></div></article></div></section>
</SitePage>}
