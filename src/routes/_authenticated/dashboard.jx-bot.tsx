import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { useAuthUser } from '@/hooks/useAuthUser';
import { createMt5License, getMt5Access, revokeMt5License } from '@/lib/mt5-licenses.functions';
import { countIpLicenses, normalizeIp, parseBinding } from '@/lib/mt5-licenses';
import { SettingsCard, SettingsRow, settingsBtn, settingsBtnPrimary, settingsField } from '@/components/settings/SettingsCard';
import { BotSetupDownloads } from '@/components/jxbot/BotSetupDownloads';
import { ConfirmDialog } from '@/components/ConfirmDialog';
export const Route=createFileRoute('/_authenticated/dashboard/jx-bot')({
  head:()=>({meta:[{title:'JX Bot — Jenvu'},{name:'description',content:'Manage IP access for the Gold M30 JX Bot.'},{property:'og:title',content:'JX Bot — Jenvu'},{property:'og:description',content:'Gold M30 bot setup and account IP licenses.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'},{name:'robots',content:'noindex'}]}),
  component:BotAccount,
});
function BotAccount(){
  const {user}=useAuthUser(),load=useServerFn(getMt5Access),create=useServerFn(createMt5License),remove=useServerFn(revokeMt5License),client=useQueryClient();
  const key=['mt5-access',user?.id];
  const query=useQuery({queryKey:key,queryFn:()=>load(),enabled:!!user,staleTime:30_000});
  const [ip,setIp]=useState(''),[deleting,setDeleting]=useState<string|null>(null);
  const add=useMutation({mutationFn:()=>create({data:{ip}}),onSuccess:r=>{if(!r.ok){toast.error(r.error);return;}setIp('');void client.invalidateQueries({queryKey:key});toast.success('IP registered');},onError:e=>toast.error(e.message)});
  const revoke=useMutation({mutationFn:(id:string)=>remove({data:{id}}),onSuccess:()=>{setDeleting(null);void client.invalidateQueries({queryKey:key});toast.success('IP removed');},onError:e=>toast.error(e.message)});
  const data=query.data,active=data?.licenses.filter(l=>!l.revoked_at)??[];
  return <main className="settings-page mx-auto w-full max-w-5xl space-y-6 px-5 pb-12 pt-5 sm:px-8"><div><h1 className="text-2xl font-medium">JX Bot</h1><p className="mt-2 text-sm text-muted-foreground">Gold XAUUSD M30 · Price Action and Sweep · 70/30 partial profit and 1R step-up trailing.</p></div>
    <SettingsCard id="bot-release" title="M30 release preparation" description="Source prepared for MetaEditor compilation and demo verification. Customer binary download remains locked until that verification is complete."><SettingsRow label="Setup files" hint="Source-free preset and PDF. No M30 trading binary is included."><BotSetupDownloads/></SettingsRow><SettingsRow label="Before live trading" hint="Use the separate M30 EA on a Gold M30 demo chart. Allow WebRequest to https://jenvu.com and set MyIP to the registered address. Broker candles and lot steps may differ from the Terminal."/><SettingsRow label="Existing releases" hint="The H1 source and stored compiled archive have not been replaced."><Link to="/jx-bot" className={settingsBtn}>Trading rules</Link></SettingsRow><SettingsRow label="Account reports"><Link to="/dashboard/bot-usage" className={settingsBtn}>Bot Usage</Link></SettingsRow></SettingsCard>
    <SettingsCard id="bot-ips" title="Registered IPs" description="Active paid plan required. Maximum 2 active IPs per user, one MT5 account per IP. Removing an IP stops its license from validating.">
      {query.isPending?<SettingsRow label="Loading IP access…"/>:query.isError?<SettingsRow label="Could not load bot access"><button className={settingsBtn} onClick={()=>void query.refetch()}>Try again</button></SettingsRow>:!data?.allowed?<SettingsRow label="Bot access unavailable"><Link to="/pricing" className={settingsBtn}>View pricing</Link></SettingsRow>:<><SettingsRow label={`${countIpLicenses(active)} / ${data.limit} IPs registered`} hint={`Account plan: ${data.plan}`}/>{active.map(l=>{const binding=parseBinding(l.mt5_account);return <SettingsRow key={l.id} label={binding.ip||'Legacy unbound account'} hint={binding.account?`MT5 account: ${binding.account}`:'MT5 account binds at validation'}><button className={settingsBtn} onClick={()=>setDeleting(l.id)}>Remove IP</button></SettingsRow>})}<SettingsRow label="Add an IP" wide><form className="flex flex-wrap gap-3" onSubmit={e=>{e.preventDefault();add.mutate();}}><input className={settingsField+' max-w-sm'} aria-label="Bot IP address" placeholder="Public IP address" value={ip} onChange={e=>setIp(e.target.value)}/><button className={settingsBtnPrimary} disabled={!normalizeIp(ip)||add.isPending||countIpLicenses(active)>=data.limit}>{add.isPending?'Registering…':'Register IP'}</button></form></SettingsRow></>}
    </SettingsCard><ConfirmDialog open={!!deleting} title="Remove this IP?" description="This bot license will stop validating. Existing trades still need local protection." variant="chat" busy={revoke.isPending} onCancel={()=>setDeleting(null)} onConfirm={()=>{if(deleting)revoke.mutate(deleting);}}/>
  </main>;
}
