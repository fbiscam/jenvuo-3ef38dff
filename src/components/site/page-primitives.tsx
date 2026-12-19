import { Check } from "lucide-react";
import type { ReactNode } from "react";

import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export const NOTCH =
  "before:absolute before:left-0 before:-top-px before:z-20 before:h-px before:w-2 before:bg-signal";

export function SectionLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="inline-flex size-4 items-center justify-center bg-primary text-primary-foreground">
        {icon}
      </span>
      <span>{children}</span>
    </div>
  );
}

export function SitePage({ children }: { children: ReactNode }) {
  return (
    <div className="site-public min-h-screen overflow-clip bg-background text-foreground">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

type WaveHeroProps = {
  label: string;
  title: [string, string];
  description: string;
  actions: ReactNode;
  artwork: ReactNode;
  children?: ReactNode;
};

/** Source-inspired page hero: title, notched rule, dots, second rule and copy. */
export function WaveHero({ label, title, description, actions, artwork, children }: WaveHeroProps) {
  return (
    <section className="relative" aria-labelledby="page-title">
      <div className="relative mx-auto max-w-[1232px] px-6 pt-11">
        <p className="text-sm text-muted-foreground">{label}</p>
        <h1
          className="mt-3 max-w-2xl text-[32px] font-normal leading-[1.22] tracking-[-0.045em] sm:text-[36px]"
          id="page-title"
        >
          {title[0]}
          <br />
          {title[1]}
        </h1>
        <div className={`relative mt-5 border-t ${NOTCH}`}>
          {artwork}
          <div className={`relative mt-48 border-t pt-4 sm:mt-56 ${NOTCH}`}>
            <p className="-ml-2 max-w-[620px] text-lg leading-9 tracking-[-0.025em] sm:text-xl sm:leading-9">
              <span className="box-decoration-clone bg-background px-2 py-1">{description}</span>
            </p>
            <div className="mt-4 flex flex-wrap gap-3">{actions}</div>
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li className="flex items-start gap-2.5 text-sm leading-6" key={item}>
          <span className="mt-1 inline-flex size-4 shrink-0 items-center justify-center bg-secondary text-secondary-foreground">
            <Check aria-hidden="true" className="size-3" strokeWidth={1.5} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
