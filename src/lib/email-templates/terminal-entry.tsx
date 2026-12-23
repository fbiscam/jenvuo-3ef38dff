import { Body, Container, Heading, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailFooter, EmailHead, EmailNotice, LogoHeader, shellStyles as s } from "./_shared";
import type { combinedEntryEmail } from "../terminal-entry-email";

type Props = ReturnType<typeof combinedEntryEmail>;
function TerminalEntryEmail({ side, entry, sl, tp, confirmedAt, previous, management }: Props) {
  return <Html lang="en"><EmailHead /><Preview>{`XAU/USD 30M ${side} entry ${entry} · SL ${sl}`}</Preview>
    <Body style={s.main}><Container style={s.container}><LogoHeader /><Section style={s.card}>
      <Heading as="h1" style={s.h1}>New {side} entry · XAU/USD 30M</Heading>
      <Text>Confirmed: {confirmedAt}</Text>
      <Text>Entry: {entry}<br />SL: {sl}<br />TP: {tp}</Text>
      <Text>{management}</Text>
      {previous && <Heading as="h2">Previous signal trade</Heading>}
      {previous ? <Text>{previous.side} · Entry {previous.entry}<br />Exit {previous.exit} ({previous.reason})<br />Exit time: {previous.time}<br />Result: {previous.points} price points, before costs</Text>
        : null}
      <Link href="https://dash.jenvu.com/terminal" style={s.button}>Open Terminal</Link>
      <Text><Link href="https://dash.jenvu.com/personal-intelligence" style={{ color: "#202124" }}>Turn entry and exit emails off in Personal Intelligence</Link></Text>
      <EmailNotice tone="warning">Indicative chart analysis, not a broker fill or financial advice. Your actual execution, spread and fees may differ. No automatic trade is placed.</EmailNotice>
      <EmailFooter />
    </Section></Container></Body></Html>;
}

export const template = {
  component: TerminalEntryEmail,
  subject: (data: Record<string, any>) => `XAU/USD 30M · ${data["side"]} entry ${data["entry"]} · SL ${data["sl"]}`,
  displayName: "Terminal combined entry and exit",
  previewData: { side: "BUY", entry: "3725.50", sl: "3695.20", tp: "Exit when a fresh opposite swing shows (HH/LH for a BUY, LL/HL for a SELL), unless SL is hit first. No fixed TP price.", confirmedAt: "2026-12-11T16:00:00Z", previous: { side: "SELL", entry: "3740.00", exit: "3725.50", reason: "Fresh swing", time: "2026-12-11T16:00:00Z", points: "14.50" } },
} satisfies TemplateEntry;