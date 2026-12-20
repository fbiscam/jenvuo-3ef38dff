import { Link } from "@tanstack/react-router";

import JenvuMark from "@/components/JenvuMark";
import PakistanFlagMark from "@/components/PakistanFlagMark";
import { ThemeToggle } from "@/components/ThemeToggle";
import { FooterWave } from "@/components/site/dotted-graphics";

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
    label: "Workspace",
    links: [
      { to: "/killzones", label: "Killzones" },
      { to: "/development", label: "Development" },
      { to: "/about", label: "About Jenvu" },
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
    label: "Trust",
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
        <div className="relative grid grid-cols-2 gap-10 border-t py-6 before:absolute before:left-0 before:top-0 before:h-px before:w-2 before:bg-signal md:grid-cols-3 md:gap-8 lg:grid-cols-[2.4fr_repeat(5,1fr)] lg:gap-6">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-[22px] font-medium leading-none tracking-[-0.035em] text-foreground">
              <JenvuMark className="h-7 w-7 shrink-0" />Jenvu
            </Link>
            <p className="mt-2 max-w-[250px] text-sm leading-6 text-muted-foreground">One connected workspace for market.</p>
            <PakistanFlagMark className="mt-5 w-[220px] max-w-full text-foreground/[0.08]" />
          </div>
          {columns.map((group) => (
            <div key={group.label}>
              <h3 className="text-sm font-medium text-foreground">{group.label}</h3>
              <ul className="mt-2 space-y-1.5">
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
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
