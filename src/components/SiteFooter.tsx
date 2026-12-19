import { Link } from "@tanstack/react-router";
import { Globe } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import JenvuMark from "@/components/JenvuMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FooterWave } from "@/components/site/dotted-graphics";
import { supabase } from "@/integrations/supabase/client";

function NewsletterSubscribe() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(target)) {
      toast.error("Please enter a valid email.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.from("newsletter_subscribers").insert({ email: target });
    setLoading(false);
    if (error && !/duplicate|unique/i.test(error.message)) {
      toast.error("Could not subscribe. Try again.");
      return;
    }
    setDone(true);
    setEmail("");
    toast.success("Subscribed — thank you!");
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 flex w-full max-w-[280px] flex-col gap-2.5">
      <label htmlFor="footer-email" className="text-[13px] text-muted-foreground">Get Jenvu updates by email</label>
      <div className="flex items-stretch">
        <input
          id="footer-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          maxLength={255}
          className="h-9 min-w-0 flex-1 border border-r-0 bg-background px-3 text-[13px] text-foreground outline-hidden placeholder:text-muted-foreground focus:border-foreground"
        />
        <button type="submit" disabled={loading || done} className="h-9 shrink-0 bg-primary px-3 text-[13px] font-medium text-primary-foreground hover:opacity-85 disabled:opacity-60">
          {done ? "Subscribed" : loading ? "…" : "Subscribe"}
        </button>
      </div>
    </form>
  );
}

const SOCIAL = {
  x: "https://x.com/itsjenvu",
  facebook: "https://www.facebook.com/jenvucompany/",
  instagram: "https://www.instagram.com/jenvucompany/",
};

type FooterLink = { to: string; label: string; href?: string };
type FooterGroup = { label: string; links: FooterLink[] };

const columns: FooterGroup[] = [
  {
    label: "Products",
    links: [
      { to: "/dashboard/terminal", label: "Jenvu Terminal" },
      { to: "/models", label: "Models" },
      { to: "/dashboard/api", label: "API Keys" },
      { to: "/download", label: "Jenvu App" },
      { to: "/dashboard/extension", label: "Browser Extension" },
      { to: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    label: "Explore",
    links: [
      { to: "/killzones", label: "Killzones" },
      { to: "/development", label: "Development" },
      { to: "/founding", label: "Founding Program" },
      { to: "/insights", label: "Blog" },
      { to: "/scam-check", label: "Scam Check" },
      { to: "/help", label: "Support" },
    ],
  },
  {
    label: "Developers",
    links: [
      { to: "/platform", label: "API Platform" },
      { to: "/docs", label: "API Docs" },
      { to: "/models", label: "Models" },
      { to: "/dashboard/api", label: "API Keys" },
      { to: "/dashboard/usage", label: "Usage" },
      { to: "/status", label: "Status" },
    ],
  },
  {
    label: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/founder", label: "Founder" },
      { to: "/contact", label: "Contact" },
      { to: "/pricing", label: "Pricing" },
      { to: "", href: SOCIAL.x, label: "X" },
      { to: "", href: SOCIAL.instagram, label: "Instagram" },
    ],
  },
  {
    label: "Legal & Trust",
    links: [
      { to: "/terms", label: "Terms of Use" },
      { to: "/privacy", label: "Privacy Policy" },
      { to: "/refund", label: "Refund Policy" },
      { to: "/cancellation", label: "Cancellation Policy" },
      { to: "/disclaimer", label: "Risk Disclaimer" },
      { to: "/help", label: "Help Center" },
    ],
  },
];

const legalLinks = [
  { to: "/terms", label: "Terms" },
  { to: "/privacy", label: "Privacy" },
  { to: "/refund", label: "Refunds" },
  { to: "/cancellation", label: "Cancellation" },
  { to: "/disclaimer", label: "Risk" },
] as const;

const linkCls = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export default function SiteFooter({ className, plain = false }: { className?: string; plain?: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className={`jenvu-site-footer hide-in-pwa relative mt-8 bg-background ${className || ""}`}>
      {!plain && <FooterWave />}
      <div className="site-edge">
        <div className="relative grid grid-cols-2 gap-10 border-t py-7 before:absolute before:left-0 before:top-0 before:h-px before:w-2 before:bg-signal md:grid-cols-3 md:gap-8 lg:grid-cols-[2.2fr_repeat(5,1fr)] lg:gap-6">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-[22px] font-medium leading-none tracking-[-0.035em] text-foreground">
              <JenvuMark className="h-7 w-7 shrink-0" />Jenvu
            </Link>
            <p className="mt-3 max-w-[250px] text-sm leading-6 text-muted-foreground">One connected workspace for market intelligence, trading research and AI models.</p>
            <NewsletterSubscribe />
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <ThemeToggle />
              <Link to="/platform" className="inline-flex items-center whitespace-nowrap border px-3 py-1.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted">Built with Jenvu</Link>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap border px-3 py-1.5 text-[13px] text-muted-foreground"><Globe className="h-3.5 w-3.5" aria-hidden /> English</span>
            </div>
          </div>
          {columns.map((group) => (
            <div key={group.label}>
              <h3 className="text-sm font-medium text-foreground">{group.label}</h3>
              <ul className="mt-3 space-y-1.5">
                {group.links.map((link) => (
                  <li key={`${link.href ?? link.to}:${link.label}`}>
                    {link.href ? (
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkCls}>{link.label}</a>
                    ) : (
                      <Link to={link.to} className={linkCls}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="relative flex flex-col gap-5 border-t py-5 before:absolute before:left-0 before:top-0 before:h-px before:w-2 before:bg-signal lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
            <span className="font-medium text-foreground">© {year} Jenvu. All rights reserved.</span>
            {legalLinks.map((link) => <Link key={link.to} to={link.to} className="text-muted-foreground transition-colors hover:text-foreground">{link.label}</Link>)}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[13px] text-muted-foreground">
            <a className="hover:text-foreground" href={SOCIAL.x} target="_blank" rel="noopener noreferrer">@itsjenvu</a>
            <a className="hover:text-foreground" href={SOCIAL.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
            <a className="hover:text-foreground" href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
