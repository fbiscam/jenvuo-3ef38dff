import { useEffect, useState } from 'react';
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Check, CircleHelp, CircleAlert, RefreshCw } from 'lucide-react';
import SiteHeader from './SiteHeader';
import { WaveHero } from './site/page-primitives';
import { FieldWave } from './site/dotted-graphics';
import { InternalActionLink } from './site/action-link';
import SiteFooter from './SiteFooter';
import { Button } from './ui/button';
import { getServiceStatus } from '@/lib/service-status.functions';
import { aggregateState, statusDays, STATE_LABEL, STATUS_GROUPS, STATUS_REFRESH_MS, type ServiceState } from '@/lib/service-status';

export const serviceStatusQuery = queryOptions({ queryKey: ['service-status'], queryFn: () => getServiceStatus({ data: { force: false } }), staleTime: 0, refetchInterval: STATUS_REFRESH_MS, refetchIntervalInBackground: false, refetchOnWindowFocus: 'always', refetchOnReconnect: 'always' });
function Indicator({ state }: { state: ServiceState }) {
  const Icon = state === 'operational' ? Check : state === 'unknown' ? CircleHelp : CircleAlert;
  return <span className={`status-indicator status-${state}`} title={STATE_LABEL[state]} aria-label={STATE_LABEL[state]}><Icon size={12} aria-hidden /></span>;
}
export default function ServiceStatusPage() {
  const { data, isFetching, isRefetchError } = useSuspenseQuery(serviceStatusQuery);
  const queryClient = useQueryClient();
  const readStatus = useServerFn(getServiceStatus);
  const refresh = useMutation({ mutationFn: () => readStatus({ data: { force: true } }), onSuccess: value => queryClient.setQueryData(serviceStatusQuery.queryKey, value) });
  const refreshing = isFetching || refresh.isPending;
  const [updated, setUpdated] = useState(data.checkedAt.replace('T', ' ').slice(0, 16) + ' UTC');
  useEffect(() => {
    const format = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'shortOffset' });
    setUpdated(format.format(new Date(data.checkedAt)));
  }, [data.checkedAt]);
  const overall = aggregateState(data.checks.map(c => c.state));
  return <div className="site-public public-cloudflare status-page">
    <SiteHeader />
    <WaveHero label="Jenvu availability" title={["Service", "Status"]} description="Current availability checks and genuine recorded observations. Explore each service and its history below." artwork={<FieldWave />} actions={<><InternalActionLink to="/help" variant="outline">Get support</InternalActionLink><InternalActionLink to="/platform">Explore the platform</InternalActionLink></>} />
    <main className="status-main">
      <div className="status-heading"><div><h2>Current availability</h2><p>Updated {updated}</p></div><Button variant="outline" size="icon" className="rounded-full" aria-label="Refresh status" title="Refresh status" disabled={refreshing} onClick={() => refresh.mutate()}><RefreshCw className={refreshing ? 'animate-spin' : ''} /></Button></div>
      {isRefetchError || refresh.isError ? <p role="alert">Latest check could not be completed. Showing the last recorded result.</p> : null}
      <div className={`status-summary status-${overall}`} role="status"><Indicator state={overall} /><div><h2>{overall === 'operational' ? 'All monitored services operational' : overall === 'unknown' ? 'Some checks could not be verified' : 'Service disruption detected'}</h2><p>{overall === 'operational' ? 'Current availability checks are passing.' : 'See individual services below for the latest availability.'}</p></div></div>
      {STATUS_GROUPS.map(group => {
        const ids = group.services.map(s => s.id);
        const state = aggregateState(ids.map(id => data.checks.find(c => c.id === id)?.state ?? 'unknown'));
        const days = statusDays(data.samples, ids, data.checkedAt);
        return <section key={group.name} className="status-group" aria-label={group.name}>
          <div className="status-group-heading"><h2>{group.name} <span>90 Days</span></h2><span className={`status-badge status-${state}`}>{STATE_LABEL[state]}</span></div>
          <div className="status-bars" aria-label={`${group.name} recorded availability over 90 days`}>{days.map(day => <span key={day.date} tabIndex={0} className={`status-bar status-${day.state}`}><span className="status-bar-tip">{day.date}<br />{day.count ? `${STATE_LABEL[day.state]} · ${day.count} observations` : 'No recorded observations'}</span></span>)}</div>
          <div className="status-history-caption"><span>90 days ago</span><span>Today</span></div>
          <div className="status-services">{group.services.map(service => <div key={service.id} className="status-service"><span>{service.name}</span><Indicator state={data.checks.find(c => c.id === service.id)?.state ?? 'unknown'} /></div>)}</div>
        </section>;
      })}
      {data.historyAvailable ? null : <p className="status-method">Recorded history is currently unavailable.</p>}
    </main>
    <SiteFooter />
  </div>;
}