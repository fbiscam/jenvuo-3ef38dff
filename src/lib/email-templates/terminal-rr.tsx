import { Body, Container, Heading, Html, Link, Preview, Section, Text } from '@react-email/components';
import { EmailFooter, EmailHead, EmailNotice, LogoHeader, shellStyles as s } from './_shared';
import type { TemplateEntry } from './registry';
import type { rrEmail } from '../terminal-entry-email';

function TerminalRREmail({ side, entry, sl, initialSl, r, lockedR, exited, exitReason }: ReturnType<typeof rrEmail>) {
  return <Html lang="en"><EmailHead /><Preview>{`XAU/USD 30M · +${r}R · SL ${sl}`}</Preview>
    <Body style={s.main}><Container style={s.container}><LogoHeader /><Section style={s.card}>
      <Heading as="h1" style={s.h1}>{`+${r}R · ${side}`}</Heading>
      <Text>{`XAU/USD 30M reached +${r}R. After the 70% partial close at +1R, keep the remaining 30% running. Suggested remaining SL: ${sl} (+${lockedR}R protected). Never move an already tighter stop backward.`}</Text>
      <Text>Entry: {entry}<br />Original SL: {initialSl}<br />Remaining SL: {sl}</Text>
      {exited && <Text>The chart trade has since exited ({exitReason}). Do not reopen it or act on this earlier milestone.</Text>}
      <Link href="https://terminal.jenvu.com/" style={s.button}>Open Terminal</Link>
      <Text><Link href="https://dash.jenvu.com/settings">Turn trade emails off in General</Link></Text>
      <EmailNotice tone="warning">Chart guidance only, not a broker execution report. No position is automatically modified. Check your broker price, costs and current Terminal status.</EmailNotice><EmailFooter />
    </Section></Container></Body></Html>;
}

export const template = {
  component: TerminalRREmail,
  subject: (data: Record<string, any>) => `XAU/USD 30M · +${data['r']}R ${data['side']} · SL ${data['sl']}`,
  displayName: 'Terminal RR and trailing SL',
  previewData: { side: 'BUY', entry: '100.00', sl: '130.00', initialSl: '90.00', r: 4, lockedR: 3, exited: false, exitReason: null },
} satisfies TemplateEntry;