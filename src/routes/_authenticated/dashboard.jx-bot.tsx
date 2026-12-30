import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthUser } from '@/hooks/useAuthUser';
import { createMt5License, getBotDownloadUrl, getMt5Access, revokeMt5License } from '@/lib/mt5-licenses.functions';
import { countIpLicenses, normalizeIp, parseBinding } from '@/lib/mt5-licenses';
import { botDistributionAllowed } from '@/lib/bot-retirement';
import { SettingsCard, SettingsRow, settingsBtn, settingsBtnPrimary, settingsField } from '@/components/settings/SettingsCard';
import { BotSetupDownloads } from '@/components/jxbot/BotSetupDownloads';
import { JxFace } from '@/components/jxbot/JxBotFeatures';
import { ConfirmDialog } from '@/components/ConfirmDialog';

export const Route = createFileRoute('/_authenticated/dashboard/jx-bot')({
  head: () => ({ meta: [
    { title: 'JX Bot — Jenvu' },
    { name: 'description', content: 'Manage Gold M30 setup, IP access and account reports for JX Bot.' },
    { property: 'og:title', content: 'JX Bot — Jenvu' },
    { property: 'og:description', content: 'Gold M30 bot setup and account IP licenses.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
    { name: 'robots', content: 'noindex' },
  ] }),
  component: BotAccount,
});

function BotAccount() {
  const { user } = useAuthUser();
  const load = useServerFn(getMt5Access);
  const create = useServerFn(createMt5License);
  const remove = useServerFn(revokeMt5License);
  const downloadUrl = useServerFn(getBotDownloadUrl);
  const client = useQueryClient();
  const key = ['mt5-access', user?.id];
  const query = useQuery({ queryKey: key, queryFn: () => load(), enabled: !!user, staleTime: 30_000 });
  const [ip, setIp] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: () => create({ data: { ip } }),
    onSuccess: (r) => {
      if (!r.ok) { toast.error(r.error); return; }
      setIp('');
      void client.invalidateQueries({ queryKey: key });
      toast.success('IP registered');
    },
    onError: (e) => toast.error(e.message),
  });
  const revoke = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => {
      setDeleting(null);
      void client.invalidateQueries({ queryKey: key });
      toast.success('IP removed');
    },
    onError: (e) => toast.error(e.message),
  });
  const download = useMutation({
    mutationFn: () => downloadUrl(),
    onSuccess: (r) => {
      if (!r.ok) { toast.error(r.error); return; }
      const a = document.createElement('a');
      a.href = r.url;
      a.download = r.filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
    onError: (e) => toast.error(e.message),
  });
  const data = query.data;
  const active = data?.licenses.filter((l) => !l.revoked_at) ?? [];
  const downloadReady = botDistributionAllowed();

  return (
    <main className="settings-page mx-auto w-full max-w-5xl space-y-6 px-5 pb-12 pt-5 sm:px-8">
      <div className="flex items-start justify-between gap-5">
        <div className="min-w-0">
          <h1 className="text-2xl font-medium">JX Bot</h1>
          <p className="mt-2 text-sm text-muted-foreground">Gold XAUUSD M30 for MetaTrader 5. Manage your IP access, setup files and account reports.</p>
        </div>
        <JxFace className="size-20 shrink-0" />
      </div>

      <SettingsCard id="bot-release" title="Gold M30 setup" description="Only the current Gold XAUUSD M30 bot is shown here. Strategy rules and source code are not exposed.">
        <SettingsRow label="Setup files" hint="Source-free preset and PDF. No M30 trading binary is included."><BotSetupDownloads /></SettingsRow>
        <SettingsRow label="Gold M30 download" hint={downloadReady ? 'A signed download is available to active paid plans.' : 'The compiled Gold M30 EX5 is locked until MT5 demo verification. No older or other bot file is offered.'}>
          <button type="button" className={settingsBtn} disabled={!downloadReady || !data?.allowed || download.isPending} onClick={() => download.mutate()}>
            <Download className="mr-2 inline size-4" />{download.isPending ? 'Preparing…' : downloadReady ? 'Download Gold M30' : 'Download locked'}
          </button>
        </SettingsRow>
        <SettingsRow label="Before live trading" hint="Use the Gold M30 bot on a demo chart first. Allow WebRequest to https://jenvu.com and set MyIP to the registered address. Broker prices and lot steps can differ." />
        <SettingsRow label="Account reports" hint="See Gold M30 balance, equity, profit or loss, trades, floating P/L and ON/OFF history."><Link to="/dashboard/bot-usage" className={settingsBtn}>Bot Usage</Link></SettingsRow>
      </SettingsCard>

      <SettingsCard id="bot-ips" title="Registered IPs" description="Active paid plan required. Maximum 2 active IPs per user. Each IP locks to the first MT5 account that validates it and cannot be switched to another account.">
        {query.isPending ? <SettingsRow label="Loading IP access…" /> : query.isError ? <SettingsRow label="Could not load bot access"><button className={settingsBtn} onClick={() => void query.refetch()}>Try again</button></SettingsRow> : !data?.allowed ? <SettingsRow label="Bot access unavailable"><Link to="/pricing" className={settingsBtn}>View pricing</Link></SettingsRow> : <>
          <SettingsRow label={`${countIpLicenses(active)} / ${data.limit} IPs registered`} hint={`Account plan: ${data.plan}`} />
          {active.map((l) => {
            const binding = parseBinding(l.mt5_account);
            return <SettingsRow key={l.id} label={binding.ip || 'IP not set'} hint={binding.account ? `Locked to MT5 account: ${binding.account}` : 'The first MT5 account to validate this IP will be locked to it.'}><button className={settingsBtn} onClick={() => setDeleting(l.id)}>Remove IP</button></SettingsRow>;
          })}
          <SettingsRow label="Add an IP" wide><form className="flex flex-wrap gap-3" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}><input className={`${settingsField} max-w-sm`} aria-label="Bot IP address" placeholder="Public IP address" value={ip} onChange={(e) => setIp(e.target.value)} /><button className={settingsBtnPrimary} disabled={!normalizeIp(ip) || add.isPending || countIpLicenses(active) >= data.limit}>{add.isPending ? 'Registering…' : 'Register IP'}</button></form></SettingsRow>
        </>}
      </SettingsCard>
      <ConfirmDialog open={!!deleting} title="Remove this IP?" description="This bot license will stop validating. Existing trades still need local protection." variant="chat" busy={revoke.isPending} onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) revoke.mutate(deleting); }} />
    </main>
  );
}
