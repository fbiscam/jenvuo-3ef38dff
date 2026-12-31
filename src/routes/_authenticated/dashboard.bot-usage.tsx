import { createFileRoute } from "@tanstack/react-router";
import TerminalBotUsagePage from '@/components/dashboard/TerminalBotUsagePage';
import { copierUsageDays } from '@/lib/copier-usage';
export const Route = createFileRoute("/_authenticated/dashboard/bot-usage")({
 validateSearch:(search:Record<string,unknown>):{page?:number;days?:number}=>({days:copierUsageDays(search["days"]),page:Number.isFinite(Number(search["page"]))?Math.max(0,Math.floor(Number(search["page"]))):0}),
 head:()=>({meta:[{title:'Bot Usage — Jenvu'},{name:'description',content:'MT5-reported trades, active positions, net profit and connection history.'},{name:'robots',content:'noindex'},{property:'og:title',content:'Bot Usage — Jenvu'},{property:'og:description',content:'MT5 trades, profit and connection history.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:BotUsage,
});
function BotUsage(){const search=Route.useSearch(),navigate=Route.useNavigate();return <TerminalBotUsagePage page={Math.max(0,Math.floor(search.page??0))} days={copierUsageDays(search.days)} onDays={days=>void navigate({to:'.',search:{page:0,days}})} onPage={page=>void navigate({to:'.',search:{page,days:search.days??7}})}/>;}
