import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getMt5Access, createMt5License, revokeMt5License, getBotDownloadUrl } from '@/lib/mt5-licenses.functions';
import { countIpLicenses, parseBinding } from '@/lib/mt5-licenses';
import { useAuthUser } from '@/hooks/useAuthUser';
import { SettingsCard, SettingsRow, settingsBtn, settingsBtnPrimary, settingsField } from '@/components/settings/SettingsCard';
import { JxFace } from '@/components/jxbot/JxBotFeatures';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

export default function TerminalBotPage(){
 const {user}=useAuthUser();const client=useQueryClient();const read=useServerFn(getMt5Access),add=useServerFn(createMt5License),remove=useServerFn(revokeMt5License),download=useServerFn(getBotDownloadUrl);
 const access=useQuery({queryKey:['mt5-access',user?.id],queryFn:()=>read(),enabled:!!user,staleTime:10000});
 const [ip,setIp]=useState(''),[confirm,setConfirm]=useState<string|null>(null);
 const refresh=()=>{void client.invalidateQueries({queryKey:['mt5-access']});void client.invalidateQueries({queryKey:['bot-usage']});};
 const create=useMutation({mutationFn:add,onSuccess:r=>{if(!r.ok){toast.error(r.error);return;}setIp('');refresh();toast.success('IP registered.');},onError:e=>toast.error(e.message)});
 const revoke=useMutation({mutationFn:remove,onSuccess:()=>{setConfirm(null);refresh();toast.success('IP removed.');},onError:e=>toast.error(e.message)});
 const release=useMutation({mutationFn:download,onSuccess:r=>{if(!r.ok){toast.error(r.error);return;}window.location.assign(r.url);},onError:e=>toast.error(e.message)});
 const data=access.data;const used=countIpLicenses(data?.licenses??[]);
 return <section className="terminal-bot-page mx-auto w-full max-w-5xl space-y-6 px-5 py-8 sm:px-8" aria-label="JX Bot management">
  <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><div><h1 className="flex items-center gap-3 text-2xl font-medium">JX Bot <JxFace className="size-7" motion="look"/></h1><p className="mt-1 text-sm text-muted-foreground">Gold M30 Terminal receiver · Ultra</p></div></div><Link to="/dashboard/bot-usage" className={settingsBtn}>Bot Usage</Link></div>
  {access.isError?<div role="alert"><p>Could not load your bot access.</p><button className={settingsBtn} onClick={()=>void access.refetch()}>Try again</button></div>:!data?<p role="status">Checking bot access…</p>:<>
  {!data.allowed&&<div className="border border-border bg-card p-5"><h2 className="font-medium">Active Ultra required</h2><p className="my-3 text-sm text-muted-foreground">Bot downloads and IP registration are available only with an active, non-trial Ultra subscription.</p><Link className={settingsBtnPrimary} to="/dashboard/billing">Manage subscription</Link></div>}
  <SettingsCard id="bot-ips" title="Registered IPs" description="Each IP links to one MT5 account; the first verified connection locks that account.">
   <SettingsRow label="IP slots" hint="Register the public IP of your MT5 computer or VPS."><span>{used} / 2 registered</span></SettingsRow>
   {data.allowed&&<SettingsRow label="Add an IP"><form className="flex max-w-full flex-wrap gap-2" onSubmit={e=>{e.preventDefault();create.mutate({data:{ip}});}}><input className={settingsField+' min-w-0 flex-1'} aria-label="Public IP address" placeholder="Public IPv4 or IPv6" value={ip} onChange={e=>setIp(e.target.value)} required/><button className={settingsBtnPrimary} disabled={used>=2||create.isPending||!ip.trim()}><Plus size={16}/>Add IP</button></form></SettingsRow>}
   {data.licenses.filter(l=>!l.revoked_at&&parseBinding(l.mt5_account).ip).map(l=>{const binding=parseBinding(l.mt5_account);return <SettingsRow key={l.id} label={binding.ip} hint={binding.account?`MT5 account ${binding.account}`:'Waiting for first MT5 connection'}><div className="flex flex-wrap items-center gap-2"><button className={settingsBtn} onClick={()=>void navigator.clipboard.writeText(l.license_key).then(()=>toast.success('Private license copied.')).catch(()=>toast.error('Could not copy.'))}><Copy size={14}/>Copy license</button><button className={settingsBtn} aria-label={`Remove IP ${binding.ip}`} onClick={()=>setConfirm(l.id)}><Trash2 size={14}/>Remove</button></div></SettingsRow>;})}
   {!used&&<SettingsRow label="No IP registered" hint="Your MT5 account appears here after a verified connection."/>}
  </SettingsCard>
  <SettingsCard id="bot-download" title="MT5 receiver" description="JX V4.09 is ready to download. Compiled EX5 with setup guide; no strategy source files.">
   <SettingsRow label="JX V4.09" hint="Compiled MT5 receiver and four-page setup guide PDF & setup."><button className={settingsBtn} disabled={!data.allowed||release.isPending} onClick={()=>release.mutate({})}><Download size={16}/>{release.isPending?'Preparing download…':'Download JX V4.09'}</button></SettingsRow>
   <SettingsRow label="Lot size" hint={<>Updated receiver: automatic 0.05 lot per $2,500, reduced for broker-calculated risk. No user lot override.<br />Broker volume steps are rounded down.</>}><span>Admin-managed auto sizing</span></SettingsRow>
   <SettingsRow label="Online controls" hint="The updated receiver reads admin sizing, confirmation and evening-pause settings online. Install the new compiled receiver once; future software capabilities can still need an update."/>
   <SettingsRow label="Connect securely" hint="Allow https://jenvu.com in MT5 Web Request. Enter your private license and the registered IP. Never share broker passwords."><ShieldCheck size={20}/></SettingsRow>
  </SettingsCard>
  <p className="text-sm leading-6 text-muted-foreground">{"\n"}</p>
  </>}
  <Dialog open={!!confirm} onOpenChange={v=>{if(!v)setConfirm(null);}}><DialogContent><DialogTitle>Remove this IP?</DialogTitle><p className="text-sm text-muted-foreground">This stops new licensed entries from this IP. Existing positions keep their broker SL; monitor them in MT5.</p><div className="flex justify-end gap-2"><button className={settingsBtn} onClick={()=>setConfirm(null)}>Cancel</button><button className={settingsBtnPrimary} disabled={revoke.isPending} onClick={()=>{if(confirm)revoke.mutate({data:{id:confirm}});}}>Remove IP</button></div></DialogContent></Dialog>
 </section>;
}
