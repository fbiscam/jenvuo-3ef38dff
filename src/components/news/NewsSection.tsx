import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function NewsSection({ icon: Icon, title, sub, id, action, children }: {
  icon: LucideIcon;
  title: string;
  sub: string;
  id: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="news-calendar-section mt-8" aria-labelledby={id}>
      <div className="news-section-heading mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={id} className="flex items-center gap-3 text-[20px] font-medium sm:text-[22px]">
            <span className="news-heading-icon"><Icon className="h-[20px] w-[20px] shrink-0" aria-hidden="true" /></span>{title}
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">{sub}</p>
        </div>
        {action}
      </div>
      <div className="news-calendar-surface console-card overflow-hidden">{children}</div>
    </section>
  );
}