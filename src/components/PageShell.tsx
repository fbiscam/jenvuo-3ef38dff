import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, Check, FileText, Mail } from "lucide-react";

import { BuyNowButton } from "@/components/BuyNowButton";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { InternalActionLink } from "@/components/site/action-link";
import {
  BiosecurityArtwork,
  FunnelArtwork,
  PartnerArtwork,
  RibbonArtwork,
  StreamWave,
} from "@/components/site/dotted-graphics";
import { NOTCH, SectionLabel } from "@/components/site/page-primitives";
import { useAuthUser } from "@/hooks/useAuthUser";

export const pillBlue =
  "inline-flex items-center gap-1.5 bg-primary px-4 py-2 text-[13px] font-medium text-primary-foreground transition hover:bg-primary/85";
export const pillOutline =
  "inline-flex items-center gap-1.5 border bg-card px-4 py-2 text-[13px] font-medium text-card-foreground transition hover:bg-secondary";
const textLink = "inline-flex items-center gap-1 text-[13px] font-medium text-foreground hover:underline";

/** Shared source-inspired public page shell; plain legal pages omit decoration. */
export function PageShell({
  eyebrow,
  title,
  intro,
  highlight,
  wide = false,
  oneLine = false,
  plain = false,
  children,
}: {
  oneLine?: boolean;
  plain?: boolean;
  eyebrow?: string;
  title: ReactNode;
  intro?: string;
  highlight?: { title: string; text: ReactNode };
  wide?: boolean;
  children: ReactNode;
}) {
  const showEyebrow = !!eyebrow && eyebrow.replace(/\\n/g, "").trim().length > 0;
  return (
    <div className="site-public public-cloudflare min-h-dvh w-full bg-background font-sans text-foreground antialiased">
      <SiteHeader />
      <section className="relative" aria-labelledby="page-shell-title">
        <div className="relative mx-auto max-w-[1232px] px-6 pt-11">
          {showEyebrow && <SectionLabel icon={<FileText className="size-2.5" />}>{eyebrow}</SectionLabel>}
          <h1
            id="page-shell-title"
            className={`mt-3 whitespace-pre-line font-normal leading-[1.22] tracking-[-0.045em] ${oneLine ? "max-w-5xl text-[28px] sm:text-[36px]" : "max-w-2xl text-[32px] sm:text-[36px]"}`}
          >
            {title}
          </h1>
          <div className={`relative mt-5 border-t ${NOTCH}`}>
            {!plain && <StreamWave />}
            <div className={`relative border-t pt-4 ${plain ? "mt-8" : "mt-48 sm:mt-56"} ${NOTCH}`}>
              {intro && (
                <p className={`-ml-2 text-lg leading-9 tracking-[-0.025em] sm:text-xl sm:leading-9 ${oneLine ? "max-w-[900px]" : "max-w-[680px]"}`}>
                  <span className="box-decoration-clone bg-background px-2 py-1 text-muted-foreground">{intro}</span>
                </p>
              )}
              {!plain && (
                <div className="mt-4 flex flex-wrap gap-3">
                  <HeroPrimaryCta />
                  {!oneLine && <Link to="/contact" className={pillOutline}>Contact sales <ArrowUpRight className="h-3.5 w-3.5" /></Link>}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {!oneLine && <PolicyHub />}

      {highlight && (
        <div className="mx-auto max-w-[1232px] px-6 pt-16 [&>section]:max-w-none">
          <Banner title={highlight.title} plain={plain}>{highlight.text}</Banner>
        </div>
      )}

      <main className={wide ? "mx-auto max-w-[1232px] px-6 py-16 sm:py-20" : "mx-auto max-w-[860px] px-6 py-12 sm:py-16"}>
        {wide ? children : (
          <>
            <div className="space-y-10 leading-relaxed [&>section]:border-b [&>section]:pb-10 [&>section:last-child]:border-b-0">{children}</div>
            <p className="mt-10 text-[13px] text-muted-foreground">Last updated · {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
          </>
        )}
      </main>

      {!plain && <NextStep />}
      <div className="hide-in-pwa"><SiteFooter plain={plain} /></div>
    </div>
  );
}

const POLICIES = [
  { to: "/terms", label: "Terms of Use" },
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/refund", label: "Refund Policy" },
  { to: "/disclaimer", label: "Risk Disclaimer" },
  { to: "/cancellation", label: "Cancellation Policy" },
  { to: "/help", label: "Help Center" },
] as const;

function PolicyHub() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!POLICIES.some((p) => p.to !== "/help" && path.endsWith(p.to))) return null;
  return (
    <div className="mx-auto mt-16 max-w-[1232px] px-6">
      <div className="flex flex-col gap-4 border-y p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
        <nav aria-label="Policies" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] md:flex-wrap md:pb-0">
          {POLICIES.map((p) => {
            const active = path.endsWith(p.to);
            return (
              <Link key={p.to} to={p.to} aria-current={active ? "page" : undefined} className={`shrink-0 border px-3 py-1.5 text-[13px] font-medium transition-colors ${active ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground hover:bg-secondary"}`}>
                {p.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 md:hidden xl:inline-flex"><FileText className="h-4 w-4" /> Official Jenvu policy</span>
          <a href="mailto:support@jenvu.com" className="inline-flex items-center gap-1.5 hover:text-foreground"><Mail className="h-4 w-4" /> support@jenvu.com</a>
        </div>
      </div>
    </div>
  );
}

export function Banner({ title, children, plain = false }: { title: string; children: ReactNode; plain?: boolean }) {
  return (
    <section className={`relative mx-auto max-w-[1200px] overflow-hidden border-y bg-card px-6 py-12 sm:px-10 ${NOTCH}`}>
      {!plain && <FunnelArtwork />}
      <div className="relative z-10">
        <h2 className="text-[26px] font-normal tracking-[-0.045em] sm:text-[30px]">{title}</h2>
        <div className="mt-4 max-w-[720px] text-[15px] leading-[1.65] text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2">{children}</div>
      </div>
    </section>
  );
}

export function NextStep() {
  const { user } = useAuthUser();
  const ghost = "inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-foreground hover:bg-secondary";
  const card = "flex flex-col border-b border-r bg-card p-7 sm:p-8";
  const ticks = (items: string[]) => (
    <ul className="mt-5 flex-1 space-y-3 text-[15px] leading-snug">
      {items.map((item) => <li key={item} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0" /><span>{item}</span></li>)}
    </ul>
  );
  return (
    <section className="hide-in-pwa mx-auto max-w-[1232px] px-6 pb-4 pt-10 sm:pt-16">
      <SectionLabel icon={<ArrowUpRight className="size-2.5" />}>Next step</SectionLabel>
      <h2 className="mt-2 text-[30px] font-normal tracking-[-0.045em] sm:text-[32px]">Take the next step</h2>
      <div className={`relative mt-6 grid border-l border-t bg-card md:grid-cols-2 ${NOTCH}`}>
        <div className={card}>
          <h3 className="text-2xl font-normal tracking-[-0.035em]">Talk to the Jenvu team</h3>
          {ticks(["Tell us what you trade", "Get help choosing a setup and plan", "Ask about account access and support"])}
          <div className="mt-8"><Link to="/contact" className={pillBlue}>Contact us</Link></div>
        </div>
        <div className={card}>
          <h3 className="text-2xl font-normal tracking-[-0.035em]">Start on your own</h3>
          {ticks(["Existing members can sign in", "Compare current plans and allowances", "Manage your API keys and usage"])}
          <div className="mt-8 flex flex-wrap gap-2">
            <BuyNowButton className={pillOutline}><ArrowUpRight className="h-3.5 w-3.5" /></BuyNowButton>
            {user ? <Link to="/dashboard" className={ghost}>Open dashboard</Link> : <Link to="/auth" className={ghost}>Sign in</Link>}
            <Link to="/pricing" className={ghost}>See pricing</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Feature({ title, text, linkLabel, href, media, caption }: { title: string; text: ReactNode; linkLabel?: string; href?: string; media: ReactNode; caption?: string }) {
  return (
    <section className={`mx-auto grid max-w-[1232px] items-center gap-8 border-t py-14 md:grid-cols-2 md:gap-14 ${NOTCH}`}>
      <div>
        <h2 className="text-[30px] font-normal leading-tight tracking-[-0.045em] sm:text-[36px]">{title}</h2>
        <div className="mt-5 text-[16px] leading-[1.65] text-muted-foreground">{text}</div>
        {linkLabel && href && <a href={href} className={`mt-7 ${textLink}`}>{linkLabel} <ArrowUpRight className="h-3.5 w-3.5" /></a>}
      </div>
      <figure>
        <div className="overflow-hidden border bg-card">{media}</div>
        {caption && <figcaption className="mt-3 text-[13px] text-muted-foreground">{caption}</figcaption>}
      </figure>
    </section>
  );
}

export function Stats({ title, text, stats, linkLabel, href }: { title: string; text: ReactNode; stats: { value: string; label: string }[]; linkLabel?: string; href?: string }) {
  return (
    <section className="mx-auto grid max-w-[1232px] items-start gap-10 py-14 md:grid-cols-[1fr_1.15fr] md:gap-14">
      <div>
        <h2 className="text-[30px] font-normal leading-tight tracking-[-0.045em] sm:text-[36px]">{title}</h2>
        <div className="mt-5 text-[16px] leading-[1.65] text-muted-foreground">{text}</div>
        {linkLabel && href && <a href={href} className={`mt-7 ${textLink}`}>{linkLabel} <ArrowUpRight className="h-3.5 w-3.5" /></a>}
      </div>
      <div className={`relative grid grid-cols-2 border-t bg-card sm:grid-cols-3 ${NOTCH}`}>
        {stats.map((stat) => (
          <div key={stat.label} className="relative border-b border-r p-5">
            <p className="text-[38px] font-normal leading-none tracking-[-0.045em] sm:text-[44px]">{stat.value}</p>
            <p className="mt-4 text-[14px] leading-snug text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const storyArtwork = [
  <RibbonArtwork key="ribbon" />,
  <PartnerArtwork key="partner" />,
  <BiosecurityArtwork key="grid" />,
];

export function StoryCards({ title, intro, cards }: { title: string; intro?: string; cards: { title: string; href: string; cta?: string }[] }) {
  return (
    <section className="mx-auto max-w-[1232px] py-14">
      <SectionLabel icon={<FileText className="size-2.5" />}>Explore</SectionLabel>
      <h2 className="mt-2 text-[30px] font-normal tracking-[-0.045em] sm:text-[32px]">{title}</h2>
      {intro && <p className="mt-4 max-w-2xl text-[16px] leading-7 text-muted-foreground">{intro}</p>}
      <div className={`relative mt-6 grid border-t bg-card md:grid-cols-3 ${NOTCH}`}>
        {cards.map((card, index) => (
          <a key={card.title} href={card.href} className="group relative flex min-h-[260px] flex-col overflow-hidden border-b border-r transition-colors hover:bg-secondary/45">
            {storyArtwork[index % storyArtwork.length]}
            <div className="relative z-10 flex flex-1 flex-col justify-between p-6">
              <p className="max-w-[330px] text-[20px] font-normal leading-7 tracking-[-0.025em]">{card.title}</p>
              <span className={`mt-6 ${textLink}`}>{card.cta ?? "Read more"} <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="text-[26px] font-normal tracking-[-0.045em]">{children}</h2>;
}

export function P({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-[1.65] text-muted-foreground">{children}</p>;
}

export function UL({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-5 text-[15px] leading-[1.65] text-muted-foreground marker:text-foreground">{children}</ul>;
}

function HeroPrimaryCta() {
  const { user, loading } = useAuthUser();
  if (loading) return <span className={`${pillBlue} invisible`} aria-hidden>Sign in</span>;
  return (
    <InternalActionLink to={user ? "/dashboard" : "/auth"} variant="primary">
      {user ? "Go to dashboard" : "Sign in"} <ArrowUpRight className="h-3.5 w-3.5" />
    </InternalActionLink>
  );
}
