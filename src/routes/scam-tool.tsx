import { z } from "zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { ScamInvestigation } from "@/components/ScamInvestigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
export const Route = createFileRoute("/scam-tool")({
  validateSearch: z.object({ tool: z.string().optional() }),
  head: () => ({ meta: [
    { title: "Scam Investigation Tools — Jenvu" },
    { name: "description", content: "Research company and website claims with opt-in public sources, AI review and practical fraud checks." },
    { property: "og:title", content: "Scam Investigation Tools — Jenvu" },
    { property: "og:description", content: "Evidence-led company, website and payment screening before you send money." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://jenvu.com/scam-tool" }] }),
  component: ScamToolPage,
});
function ScamToolPage() { return <div className="public-cloudflare min-h-dvh bg-background text-foreground"><SiteHeader /><main className="jenvu-home-content mx-auto max-w-[1200px] px-5 pb-16 pt-10 sm:px-8"><Link to="/scam-check" className="inline-flex items-center gap-2 text-sm text-gc-ink-muted"><ArrowLeft size={15} /> Back to Scam Check</Link><h1 className="mt-5 text-[34px] font-medium tracking-tight sm:text-[46px]">Scam investigation tools</h1><p className="mb-8 mt-3 max-w-2xl text-base leading-relaxed text-gc-ink-muted">Screen a request, research the public record and review the evidence before paying.</p><ScamInvestigation compact /></main><SiteFooter /></div>; }
