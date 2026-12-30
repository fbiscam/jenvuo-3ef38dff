import { Body, Container, Heading, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EmailFooter, EmailHead, EmailNotice, LogoHeader, shellStyles as s } from "./_shared";
import type { exitEmail } from "../terminal-entry-email";

type Props = ReturnType<typeof exitEmail>;
function TerminalExitEmail({ side, entry, sl, exit, swing, exitAt, points }: Props) {
  return <Html lang="en"><EmailHead /><Preview>{`XAU/USD 30M exit ${side} at ${exit} · ${swing}`}</Preview>
    <Body style={s.main}><Container style={s.container}><LogoHeader /><Section style={s.card}>
      <Heading as="h1" style={s.h1}>Exit {side} · XAU/USD 30M</Heading>
      <Text>The chart recorded {swing}, so the strategy exits this {side} trade. Check your broker position immediately; this email does not close it automatically.</Text>
      <Text>Exit: {exit}<br />Exit time: {exitAt}<br />Entry: {entry}<br />SL: {sl}<br />Result: {points} price points, before costs</Text>
      <Link href="https://terminal.jenvu.com/" style={s.button}>Open Terminal</Link>
      <Text><Link href="https://dash.jenvu.com/settings" style={{ color: "#202124" }}>Turn trade emails off in General</Link></Text>
      <EmailNotice tone="warning">Indicative chart analysis, not a broker fill or financial advice. Your actual execution, spread and fees may differ. No automatic trade is closed.</EmailNotice>
      <EmailFooter />
    </Section></Container></Body></Html>;
}

export const template = {
  component: TerminalExitEmail,
  subject: (data: Record<string, any>) => `XAU/USD 30M · Exit ${data["side"]} at ${data["exit"]} · ${data["label"] ?? "opposite swing"}`,
  displayName: "Terminal fresh-swing exit",
  previewData: { side: "BUY", entry: "3725.50", sl: "3695.20", exit: "3741.80", swing: "fresh HH swing high", label: "HH swing", exitAt: "2026-12-11T17:15:00Z", points: "16.30" },
} satisfies TemplateEntry;
