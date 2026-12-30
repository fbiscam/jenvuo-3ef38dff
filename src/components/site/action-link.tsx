import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export type PublicRoute =
  | "/"
  | "/about"
  | "/auth"
  | "/contact"
  | "/dashboard"
  | "/dashboard/jx-bot"
  | "/dashboard/api"
  | "/dashboard/models"
  | "/dashboard/news"
  | "/dashboard/terminal"
  | "/disclaimer"
  | "/refund"
  | "/docs"
  | "/download"
  | "/founder"
  | "/founding"
  | "/help"
  | "/insights"
  | "/killzones"
  | "/jx-bot"
  | "/models"
  | "/platform"
  | "/pricing"
  | "/products"
  | "/scam-check"
  | "/status";

type ActionVariant = "primary" | "secondary" | "outline";

type ActionLinkProps = ComponentProps<"a"> & {
  variant?: ActionVariant;
  showArrow?: boolean;
};

type InternalActionLinkProps = {
  to: PublicRoute;
  children: ReactNode;
  className?: string;
  variant?: ActionVariant;
  showArrow?: boolean;
  "aria-label"?: string;
};

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/85",
  secondary: "bg-secondary text-secondary-foreground hover:bg-muted",
  outline: "border border-border bg-card text-card-foreground hover:bg-secondary",
};

const actionClass = (variant: ActionVariant, className?: string) =>
  cn(
    "inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap px-3 py-2 text-[13px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
    variants[variant],
    className,
  );

export function ActionLink({
  className,
  variant = "secondary",
  showArrow = true,
  children,
  ...props
}: ActionLinkProps) {
  return (
    <a className={actionClass(variant, className)} target="_blank" rel="noreferrer" {...props}>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">{children}</span>
      {showArrow ? <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.6} /> : null}
    </a>
  );
}

export function InternalActionLink({
  to,
  className,
  variant = "secondary",
  showArrow = true,
  children,
  "aria-label": ariaLabel,
}: InternalActionLinkProps) {
  return (
    <Link aria-label={ariaLabel} className={actionClass(variant, className)} to={to}>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">{children}</span>
      {showArrow ? <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.6} /> : null}
    </Link>
  );
}
