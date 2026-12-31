import { createFileRoute } from "@tanstack/react-router";
import TerminalBotPage from '@/components/dashboard/TerminalBotPage';
export const Route = createFileRoute("/_authenticated/dashboard/jx-bot")({
 head:()=>({meta:[{title:'JX Bot — Jenvu'},{name:'description',content:'Manage your Ultra Gold M30 receiver and two licensed IPs.'},{name:'robots',content:'noindex'},{property:'og:title',content:'JX Bot — Jenvu'},{property:'og:description',content:'Ultra Gold M30 receiver and registered IPs.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'}]}),
 component:()=> <TerminalBotPage/>,
});
