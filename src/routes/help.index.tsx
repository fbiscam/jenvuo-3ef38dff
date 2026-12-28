import * as React from "react";
import SiteHeader from "@/components/SiteHeader";
import { createFileRoute, Link, useNavigate, useLocation } from "@tanstack/react-router";
import { Search, ArrowRight, ChevronDown, Send } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";
import { WaveHero, NOTCH } from "@/components/site/page-primitives";
import { InternalActionLink } from "@/components/site/action-link";
import { PartnerArtwork } from "@/components/site/dotted-graphics";
import PublicFaqs from "@/components/PublicFaqs";

import { collections, allArticles } from "@/lib/help-content";
import { SUPPORT_GUIDES } from "@/lib/support-guides";

export const Route = createFileRoute("/help/")({
  head: () => ({
    meta: [
      { title: "Help Center — Guides, FAQs & Support | Jenvu AI" },
      { name: "description", content: "Jenvu AI Help Center — guides and troubleshooting for the built-in trading terminal, ICT/SMC signal engine, billing and account security." },
      { name: "keywords", content: "Jenvu help, Jenvu terminal support, ICT SMC signals help, Gold BTCUSD EURUSD trading AI FAQ, Jenvu billing" },
      { property: "og:title", content: "Help Center — Jenvu AI" },
      { property: "og:description", content: "Guides, FAQs and troubleshooting for Jenvu's built-in trading terminal, signal engine and billing." },
      { property: "og:url", content: "https://support.jenvu.com/" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Help Center — Jenvu AI" },
      { name: "twitter:description", content: "Guides, FAQs and troubleshooting for the Jenvu built-in trading terminal." },
    ],
    links: [{ rel: "canonical", href: "https://support.jenvu.com/" }],
  }),
  component: HelpCenterPage,
});

const SANS = "font-sans";


function HelpCenterPage() {
  const [q, setQ] = React.useState("");
  const navigate = useNavigate();
  const hash = useLocation({ select: (l) => l.hash });

  const results = React.useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    return allArticles()
      .filter(({ article }) => {
        const haystack = [
          article.title,
          article.summary,
          ...article.body.map((b) =>
            b.type === "ul" || b.type === "ol" ? b.items.join(" ") : b.content,
          ),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(term);
      })
      .slice(0, 6);
  }, [q]);

  const [picked, setPicked] = React.useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = React.useState(true);
  const shown = picked.length ? collections.filter((c) => picked.includes(c.slug)) : collections;
  const toggle = (s: string) => setPicked((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const faqs = [
    { q: "Is trading risk-free or refundable?", a: "No. Trade at your own risk: you can lose all your capital. Jenvu provides educational tools, not financial advice or broker execution, and is not responsible for trading losses to the fullest extent permitted by law. Plan purchases and renewals are non-refundable except where mandatory law requires otherwise. Read the Risk Disclaimer and Refund Policy before paying." },
    { q: "What do the paid plans cost?", a: "Ultra costs $199 monthly: 24/7 Terminal access, all indicators and $47 API credit. News includes Gold, Bitcoin and EUR/USD. API usage still has credit, daily-token and request limits. Existing subscriptions retain their purchased terms; new purchases use this single plan." },
    { q: "How do I cancel my plan?", a: "Open Dashboard → Billing and choose Cancel plan. Cancellation ends paid features immediately and removes remaining plan credit. To keep your paid access until expiry, simply do not make another renewal payment. See the Cancellation policy for details." },
    { q: "How do I get a Jenvu account?", a: "Jenvu is invite-only. Existing members sign in at auth.jenvu.com/sign-in; new Founding Program applications are currently closed at jenvu.com/founding. One person may hold only one account, and each email belongs to one account. Every new account starts on the Free plan. Terminal access requires an active paid or authorized Founding trial plan; credit alone cannot unlock it." },
    { q: "Who can use the Terminal?", a: "An active paid or authorized Founding trial plan is required. The current Ultra plan includes 24/7 access, all indicators, Swing price action and Fresh sweep. Fresh FVG remains an optional indicator, not a separate strategy. Previously purchased plans keep their original terms until expiry. Chart AI also requires available API credit and remains subject to API limits." },
    { q: "How many API keys do I get?", a: "Free 1, Pro 5, Elite 7 and Ultra 9. Create and revoke them on Dashboard → API Keys." },
    { q: "How do I contact Jenvu support?", a: "Email support@jenvu.com or use the Contact page. We reply within one business day, Monday to Friday." },
  ];

  return (
    <div className={`site-public public-cloudflare support-page min-h-dvh bg-background text-gc-ink ${SANS} antialiased`}>
      <SiteHeader />
      <main>
      <WaveHero label="Jenvu support" title={["Jenvu", "Customer Care"]} description="Check our self-serve guides or learn more about getting help with your account, billing and the Terminal. Choose the topic that's right." artwork={<PartnerArtwork />} actions={<><InternalActionLink to="/auth" variant="primary">Sign in</InternalActionLink><InternalActionLink to="/contact" variant="outline">Contact the team</InternalActionLink></>} />
      <div className="mx-auto max-w-[1232px] px-6">
        <section className={`relative mt-16 border bg-card p-6 sm:p-8 ${NOTCH}`}>
          <p className="text-sm">Looking for something else?</p>
          <p className="mt-4 max-w-2xl text-base leading-7">Talk directly with our team about partnerships, press or anything else on the <Link to="/contact" className="underline">Contact page</Link>.</p>
        </section>

        {/* PLATFORM GUIDES — homepage links jump to these by #id */}
        <section className={`relative border-t border-gc-line py-14 ${NOTCH}`}>
          <h2 className="text-[34px] tracking-tight">Platform guides</h2>
          <p className="mt-4 line-clamp-3 max-w-[830px] text-[16px] text-gc-ink-muted">Quick answers on the main Jenvu tools.</p>
          <div className="mt-8 grid grid-cols-1 border-l border-t sm:grid-cols-2 xl:grid-cols-3">
            {SUPPORT_GUIDES.map((g) => (
              <div key={g.id} id={g.id} className={`scroll-mt-28 border-b border-r p-6 transition ${hash === g.id ? "border-gc-blue-deep bg-gc-sky" : "border-gc-line"}`}>
                <h3 className="line-clamp-2 text-[20px] leading-snug">{g.title}</h3>
                <p className="mt-3 line-clamp-3 text-[16px] leading-relaxed text-gc-ink-muted">{g.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FILTER + CONTENT */}
        <section className="grid gap-6 pb-16 lg:grid-cols-[307px_1fr]">
          <aside className="h-fit border border-gc-line bg-background shadow-sm lg:sticky lg:top-24">
            <div className="border-b border-gc-line px-6 py-6 text-[13px] uppercase tracking-wide text-gc-ink-muted">Filter by</div>
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} className="flex w-full items-center justify-between px-6 py-6 text-[15px]">
              Filters <ChevronDown className={`h-5 w-5 transition ${filtersOpen ? "rotate-180" : ""}`} />
            </button>
            {filtersOpen && (
              <div className="space-y-5 px-6 pb-7">
                {collections.map((c) => (
                  <label key={c.slug} className="flex cursor-pointer items-center gap-4 text-[16px] text-gc-ink-muted">
                    <input type="checkbox" checked={picked.includes(c.slug)} onChange={() => toggle(c.slug)} className="h-[18px] w-[18px] accent-[var(--gc-blue-deep)]" />
                    {c.title}
                  </label>
                ))}
              </div>
            )}
          </aside>

          <div className="min-w-0">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gc-ink-muted" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && results[0]) {
                    navigate({ to: "/help/$collection/$slug", params: { collection: results[0].collection.slug, slug: results[0].article.slug } });
                  }
                }}
                placeholder="Search"
                aria-label="Search help articles"
                className="w-full rounded-none border border-gc-ink-muted/60 bg-background py-4 pl-12 pr-12 text-[16px] outline-none focus:border-gc-blue-deep"
              />
              <Send className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gc-ink-muted" />
              {q.trim() && (
                <div className="absolute z-20 mt-2 w-full overflow-hidden border border-gc-line bg-background shadow-lg">
                  {results.length === 0 ? (
                    <div className="px-4 py-6 text-sm text-gc-ink-muted">No articles match "{q}".</div>
                  ) : (
                    results.map(({ collection, article }) => (
                      <Link key={`${collection.slug}/${article.slug}`} to="/help/$collection/$slug" params={{ collection: collection.slug, slug: article.slug }} className="flex items-start justify-between gap-4 border-b border-gc-line px-4 py-3 last:border-b-0 hover:bg-gc-canvas">
                        <div>
                          <div className="text-sm font-medium">{article.title}</div>
                          <div className="mt-1 text-xs text-gc-ink-muted">{collection.title}</div>
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-gc-ink-muted" />
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            {shown.map((c) => (
              <div key={c.slug} className="mt-14 border-b border-gc-line pb-12 last:border-b-0">
                <h2 className="text-[34px] tracking-tight">{c.title}</h2>
                <p className="mt-4 line-clamp-3 text-[16px] text-gc-ink-muted">
                  {c.description}{" "}
                  <Link to="/help/$collection" params={{ collection: c.slug }} className="text-gc-blue-deep underline">See all {c.articles.length} articles</Link>.
                </p>
                <div className="mt-8 grid grid-cols-1 border-l border-t sm:grid-cols-2 xl:grid-cols-3">
                  {c.articles.slice(0, 6).map((a) => (
                    <Link key={a.slug} to="/help/$collection/$slug" params={{ collection: c.slug, slug: a.slug }} className="public-invert-card border-b border-r border-gc-line p-6 transition-colors">
                      <div className="line-clamp-2 text-[20px] leading-snug">{a.title}</div>
                      <div className="mt-3 text-[16px] leading-relaxed text-gc-ink-muted line-clamp-3">{a.summary}</div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>

      <div className="jx-mobile-content">
        <PublicFaqs title="Support FAQs" faqs={faqs} expandAll />
      </div>

      </main>
      <SiteFooter />
    </div>
  );
}
