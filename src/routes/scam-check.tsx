import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { ScamInvestigation } from "@/components/ScamInvestigation";
export const Route = createFileRoute("/scam-check")({
  validateSearch: z.object({ tool: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Scam Check — AI & Public Evidence | Jenvu" },
    { name: "description", content: "Investigate companies, brokers, websites, payment requests and messages with pattern checks, AI review and opt-in public web evidence." },
    { property: "og:title", content: "Scam Check — AI & Public Evidence | Jenvu" },
    { property: "og:description", content: "Check warning signs, compare live sources and see practical verification steps before sending money." },
    { property: "og:type", content: "website" }, { property: "og:url", content: "https://jenvu.com/scam-check" }, { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://jenvu.com/scam-check" }] }),
  component: ScamCheckPage,
});
function ScamCheckPage() { return <div className="public-cloudflare min-h-dvh bg-background text-foreground"><SiteHeader /><main className="jenvu-home-content mx-auto max-w-[1200px] px-5 pb-16 sm:px-8"><section className="pb-8 pt-12 sm:pb-10 md:pt-16"><span className="inline-flex items-center gap-2 rounded-full bg-gc-surface px-3 py-1.5 text-xs"><ShieldCheck size={14} /> Jenvu safety desk</span><h1 className="mt-5 text-[38px] font-medium leading-[1.08] tracking-tight sm:text-[54px]">Check the claims.<br />Before you trust.</h1><p className="mt-5 max-w-[680px] text-base leading-relaxed text-gc-ink-muted">Go beyond a suspicious-looking link. Investigate websites and companies with live public sources, AI review and clear next steps—not a false promise of safety.</p></section><ScamInvestigation /></main><SiteFooter /></div>; }
