import { Body, Container, Heading, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailFooter, EmailHead, EmailNotice, LogoHeader, shellStyles as s } from "./_shared";
import type { breakevenEmail } from "../terminal-entry-email";

function TerminalBreakevenEmail({ side, entry, sl, initialSl, partialClosePercent, remainingPercent, exited, exitReason }: ReturnType<typeof breakevenEmail>) {
  return <Html lang="en"><EmailHead /><Preview>XAU/USD 30M · +1R Breakeven</Preview>
    <Body style={s.main}><Container style={s.container}><LogoHeader /><Section style={s.card}>
      <Heading as="h1" style={s.h1}>Breakeven</Heading>
      <Text>XAU/USD 30M {side} reached +1R. Manually close {partialClosePercent}% and keep {remainingPercent}% running with SL at Entry or the more protective current trailing level below. Never move a tighter stop backward or repeat an already completed partial close.</Text>
      <Text>Entry: {entry}<br />Original SL: {initialSl}<br />Remaining SL: {sl}</Text>
      {exited && <Text>The chart trade has since exited ({exitReason}). Check current Terminal status before acting on this earlier milestone.</Text>}
      <Link href="https://terminal.jenvu.com/" style={s.button}>Open Terminal</Link>
      <Text><Link href="https://dash.jenvu.com/settings">Turn trade emails off in General</Link></Text>
      <EmailNotice tone="warning">Chart guidance only, not a broker execution report. No position is automatically closed or modified. Fees, spread and slippage still apply.</EmailNotice><EmailFooter />
    </Section></Container></Body></Html>;
}

export const template = {
  component: TerminalBreakevenEmail, subject: "Breakeven", displayName: "Terminal +1R Breakeven",
  previewData: { side:"BUY",entry:"3725.50",sl:"3725.50",initialSl:"3695.20",partialClosePercent:70,remainingPercent:30,exited:false,exitReason:null },
} satisfies TemplateEntry;