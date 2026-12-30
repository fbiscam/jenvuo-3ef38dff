import { createFileRoute } from '@tanstack/react-router';
import { Bot } from 'lucide-react';
import { InternalActionLink } from '@/components/site/action-link';
import { NOTCH, SectionLabel, SitePage } from '@/components/site/page-primitives';
import { BotSetupDownloads } from '@/components/jxbot/BotSetupDownloads';
import { useState } from 'react';
import BotCodingPreview from '@/components/jxbot/BotCodingPreview';
import { JxBotFeatures, JxFace } from '@/components/jxbot/JxBotFeatures';
import { TERMINAL_PLANS } from '@/lib/funded-tiers';
const plan = TERMINAL_PLANS[0]!;
export const Route = createFileRoute('/jx-bot')({
  head: () => ({
    meta: [{title:'JX Bot — Gold M30 · Jenvu'}, {name:'description',content:'JX Bot for MetaTrader 5: Gold M30 High/Low, Price Action and Sweep rules, partial profit and step-up trailing. IP-verified access; demo testing required.'}, {property:'og:title',content:'JX Bot — Gold M30 · Jenvu'}, {property:'og:description',content:'Closed-candle Gold trading automation with partial profit, session and news pauses. No profit guarantee.'}, {property:'og:type',content:'website'}, {name:'twitter:card',content:'summary'}],
    links:[{rel:'canonical',href:'https://jenvu.com/jx-bot'}],
  }),
  component: JxBotPage,
});
const faq = [
  ['What does JX Bot trade?', 'Gold XAUUSD on M30 only. Broker Gold suffixes are supported. It uses the Terminal-style closed-candle High/Low, Price Action and Sweep approach; broker prices and fills can differ.'],
  ['How many IPs can I use?', 'Maximum 2 active IPs per user on an active paid plan, across all tiers. Each IP binds to one MT5 account. Free, trial and expired accounts cannot unlock Bot access.'],
  ['Which MT5 settings are visible?', 'Only MyIP and InpMagic. Register your public IP in the dashboard and use a unique Magic number. Trading settings stay inside the compiled engine.'],
  ['How are trades protected?', 'Partial profit and step-up trailing protect the running position. Broker volume steps can change the requested 70/30 split. Stops, slippage and gaps can still cause a loss. There is no fixed take-profit or guaranteed return.'],
  ['Does it pause for news?', 'High-impact relevant news blocks new entries 30 minutes before and after. Existing positions retain their stop and trailing management during news and session pauses.'],
  ['What is included in the download?', 'The setup preset and PDF contain no strategy source. The compiled M30 EX5 customer release remains locked until MetaEditor compilation and demo verification. Customer packages must not include MQ5 or MQH files.'],
  ['Is the strategy impossible to copy?', 'No software can promise absolute protection from reverse engineering. Jenvu does not distribute strategy source to customers, and its assistants refuse requests to reproduce private Bot rules or code.'],
];
function JxBotPage(){
  const [open,setOpen]=useState<number|null>(null);
  return <SitePage><div className="jx-bot-page">
    <section className="mx-auto max-w-[1232px] px-6 pt-16 text-center"><JxFace className="size-20"/><p className="mt-6 text-sm">JX Bot · MetaTrader 5</p><h1 className="mt-4 text-4xl font-normal tracking-tight sm:text-5xl">Your Gold strategy.<br/>On your MT5 desk.</h1><p className="mx-auto mt-6 max-w-2xl text-base leading-8">Gold M30 automation based on the Terminal’s High/Low, Price Action and Sweep approach. A focused trading workspace with IP-verified access and protected running positions.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><InternalActionLink to="/pricing" variant="primary">Included in the plan</InternalActionLink><InternalActionLink to="/dashboard/jx-bot">Manage Bot IPs</InternalActionLink></div><BotCodingPreview/></section>
    <JxBotFeatures/>
    <section className="mx-auto my-20 max-w-[1232px] px-6" aria-labelledby="bot-setup"><div className={`relative grid border-l border-t md:grid-cols-2 ${NOTCH}`}><article className="border-b border-r bg-card p-7"><h2 id="bot-setup" className="text-2xl font-normal">Your setup files.</h2><p className="mt-4 text-sm leading-7">Get the source-free preset and PDF guide. Only MyIP and InpMagic are configurable. The M30 compiled customer release is still awaiting MetaEditor compilation and demo verification; these setup files are not a trading binary.</p><BotSetupDownloads/><p className="mt-5 text-xs leading-6 text-muted-foreground">Broker candles, spreads, fills and lot steps differ from Terminal. Demo-test before real funds. Keep MT5 or your VPS running.</p></article><article className="border-b border-r bg-feature p-7 text-feature-foreground"><h3 className="text-2xl font-normal">Same plan. No extra Bot price.</h3><p className="mt-4 text-sm leading-7">Jenvu {plan.name}: ${plan.price} per 30-day month, 24/7 Terminal access, every indicator, JX Bot and ${plan.credit} API credit. Active paid plan required. Maximum 2 active IPs per user, one MT5 account per IP.</p><div className="mt-6 flex flex-wrap gap-3"><InternalActionLink to="/pricing" variant="primary">View pricing</InternalActionLink><InternalActionLink to="/contact">Bot setup help</InternalActionLink></div></article></div></section>
    <section className="mx-auto mb-28 max-w-[1232px] px-6" aria-labelledby="bot-faq"><SectionLabel icon={<Bot className="size-2.5"/>}>The details</SectionLabel><h2 id="bot-faq" className="mt-3 text-3xl font-normal">Frequently asked questions.</h2><div className="mt-5 border-t">{faq.map(([q,a],i)=><div key={q} className="border-b"><button type="button" className="flex w-full items-center justify-between gap-6 py-5 text-left" aria-expanded={open===i} aria-controls={`bot-answer-${i}`} onClick={()=>setOpen(open===i?null:i)}><span>{q}</span><span aria-hidden>{open===i?'−':'+'}</span></button><div id={`bot-answer-${i}`} hidden={open!==i}><p className="max-w-3xl pb-6 text-sm leading-7">{a}</p></div></div>)}</div></section>
  </div></SitePage>;
}
