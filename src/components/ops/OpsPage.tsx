import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Lock, Moon, Sun } from "lucide-react";
import JenvuMark from "@/components/JenvuMark";
import { opsLock } from "@/lib/ops-gate.functions";
import { applyHtmlTheme, readSiteTheme, saveSiteTheme } from "@/lib/site-theme";

/**
 * Shared look for every Ops Console page (hub tools, admin pages, payments,
 * inbox). Same theme as the dashboard console: page canvas, soft rounded
 * console cards (#F4F4F4 on white, #141414 on black), pill tabs and black
 * primary buttons. Restyle here once, never per admin page.
 */

type OpsPageProps = {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  /** Sub-navigation (tabs) rendered under the header. */
  tabs?: ReactNode;
  /** Use outside the dashboard layout (own route, no page padding to cancel). */
  standalone?: boolean;
  children: ReactNode;
};

/** True inside `OpsStandalone`: pages render as their own console page (no dashboard frame). */
export const OpsStandaloneContext = createContext(false);

const OPS_FONT = "font-sans";

export function OpsPage({ title, description, icon: _icon, actions, tabs, standalone: standaloneProp, children }: OpsPageProps) {
  const standalone = useContext(OpsStandaloneContext) || !!standaloneProp;
  if (standalone) {
    // Jenvu dashboard-matched console frame: branded top bar, title, pill tabs, rounded section cards.
    return (
      <div className={`ops-console min-h-dvh w-full bg-background text-[14px] text-foreground antialiased ${OPS_FONT}`}>
        <div className="ops-zoom" style={{ minHeight: 0 }}>
          <div className="ops-line sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
            <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center justify-between gap-3 px-5 sm:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <a href={opsHubHref()} suppressHydrationWarning className="inline-flex items-center gap-2 text-foreground transition hover:opacity-80">
                  <JenvuMark className="h-6 w-6 shrink-0 text-foreground" />
                  <span className="text-[15px] font-medium tracking-tight">Jenvu</span>
                </a>
                <span className="text-muted-foreground/50">/</span>
                <a
                  href={opsHubHref()}
                  suppressHydrationWarning
                  className="ops-btn inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-foreground transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Ops Console
                </a>
              </div>
              <div className="flex items-center gap-2">
                <OpsHeaderTools />
              </div>
            </div>
          </div>
          <header className="mx-auto w-full max-w-[1120px] px-5 pt-7 sm:px-8 lg:pt-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <h1 className="truncate text-[28px] font-normal tracking-tight text-foreground sm:text-[32px]">{title}</h1>
                {description && <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">{description}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            </div>
          </header>
          {tabs && (
            <div className="mx-auto w-full max-w-[1120px] px-5 pt-5 sm:px-8">
              <div
                className="ops-tabs flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1 text-[13px] [scrollbar-width:none] sm:w-fit"
                role="tablist"
              >
                {tabs}
              </div>
            </div>
          )}
          <div className="ops-content mx-auto w-full max-w-[1120px] space-y-5 px-5 pb-12 pt-5 sm:px-8">{children}</div>
        </div>
      </div>
    );
  }
  // Inside the dashboard frame (kept for any page still shown there).
  return (
    <div
      className={`ops-console text-foreground ${standalone ? "ops-zoom min-h-dvh w-full bg-background px-5 pt-8 sm:px-8 lg:pt-10" : "w-full"}`}
    >
      <div className="mx-auto w-full max-w-[1100px] pb-10">
        <a
          href={opsHubHref()}
          suppressHydrationWarning
          className="mb-4 inline-flex items-center gap-1.5 text-[14px] text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Ops Console
        </a>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate text-[30px] font-normal tracking-tight text-foreground sm:text-[34px]">{title}</h1>
            {description && <p className="mt-1 text-[14px] text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
        {tabs && (
          <div className="mt-5 flex max-w-full items-center gap-1 overflow-x-auto text-[14px] [scrollbar-width:none]" role="tablist">
            {tabs}
          </div>
        )}
        <div className="ops-content mt-5 space-y-6">{children}</div>
      </div>
    </div>
  );
}

/** Small numeric pill (1, 2, 3 …) used on tabs and hub tiles for new items. */
export function OpsCount({ value, className = "" }: { value?: number; className?: string }) {
  if (!value) return null;
  return (
    <span
      aria-label={`${value} new`}
      className={`ops-count inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums leading-none ${className}`}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}

export function OpsTab({
  active,
  onClick,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  /** New-item count shown as a pill next to the label. */
  count?: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="tab"
      aria-selected={active}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 transition ${
        active ? "ops-tab-active font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
      <OpsCount value={count} />
    </button>
  );
}

export type OpsStat = { label: string; value: ReactNode; hint?: ReactNode; tone?: OpsTone };

/** Row of headline numbers, one console card each. */
export function OpsStats({ items }: { items: OpsStat[] }) {
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(165px,1fr))]">
      {items.map((s) => (
        <div key={s.label} className="ops-card min-w-0 rounded-3xl px-5 py-4 sm:p-5">
          <div className="text-[13px] text-muted-foreground">{s.label}</div>
          <div className={`mt-1.5 truncate text-[24px] font-normal leading-tight tabular-nums sm:text-[26px] ${s.tone ? TONE_TEXT[s.tone] : "text-foreground"}`}>
            {s.value}
          </div>
          {s.hint && <div className="mt-1.5 truncate text-[12px] text-muted-foreground">{s.hint}</div>}
        </div>
      ))}
    </section>
  );
}

export function OpsSection({
  title,
  actions,
  children,
  flush,
}: {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** Remove inner padding (for edge-to-edge tables). */
  flush?: boolean;
}) {
  return (
    <section className="pt-2 first:pt-0">
      {(title || actions) && (
        <div className="mb-3 mt-5 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-[18px] font-normal tracking-tight text-foreground">{title}</h2>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={`ops-card overflow-hidden rounded-3xl ${flush ? "" : "p-5 sm:p-6"}`}>{children}</div>
    </section>
  );
}

export function OpsBody({ children }: { children: ReactNode }) {
  return <div className="space-y-4">{children}</div>;
}

export function OpsState({
  title,
  description,
  standalone: standaloneProp,
  action,
}: {
  title: string;
  description?: string;
  standalone?: boolean;
  action?: ReactNode;
}) {
  const standalone = useContext(OpsStandaloneContext) || !!standaloneProp;
  return (
    <div
      className={`ops-console flex flex-col items-center justify-center bg-background px-6 text-center ${standalone ? OPS_FONT : ""} ${
        standalone ? "min-h-dvh" : "-mx-5 -mt-7 -mb-7 min-h-[calc(100dvh-4rem)] sm:-mx-8"
      }`}
    >
      <div className="ops-card rounded-2xl px-8 py-7">
        <p className="text-sm font-medium text-foreground">{title}</p>
        {description && <p className="mt-2 max-w-sm text-[14px] text-muted-foreground">{description}</p>}
        {action && <div className="mt-4 flex justify-center">{action}</div>}
      </div>
      {standalone && (
        <a href={opsHubHref()} suppressHydrationWarning className="mt-4 inline-flex items-center gap-1.5 text-[14px] text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> Ops Console
        </a>
      )}
    </div>
  );
}

/** Black/white theme switch and Lock button shown on every standalone console page. */
export function OpsHeaderTools() {
  const lock = useServerFn(opsLock);
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(readSiteTheme() === "dark"), []);
  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    saveSiteTheme(next);
    applyHtmlTheme(window.location.pathname);
    setDark(!dark);
  };
  async function onLock() {
    try {
      window.sessionStorage.removeItem("jenvu_ops_token");
    } catch {
      /* ignore */
    }
    try {
      await lock({});
    } finally {
      window.location.assign("/ops-x9k2-7m4n");
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={toggleTheme}
        className="ops-btn inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground transition"
        aria-label={dark ? "White theme" : "Black theme"}
        title={dark ? "White theme" : "Black theme"}
      >
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
      <button type="button" onClick={() => void onLock()} className={ops.btn} title="Lock console">
        <Lock className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Lock</span>
      </button>
    </>
  );
}

export type OpsTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_TEXT: Record<OpsTone, string> = {
  success: "text-gc-success",
  warning: "text-gc-amber",
  danger: "text-gc-red",
  info: "text-foreground",
  neutral: "text-foreground",
};

const TONE_BADGE: Record<OpsTone, string> = {
  success: "bg-gc-green-soft text-gc-success",
  warning: "bg-gc-yellow-soft text-gc-amber",
  danger: "bg-gc-red-soft text-gc-red",
  info: "ops-chip text-foreground",
  neutral: "ops-chip text-muted-foreground",
};

export function OpsBadge({ tone = "neutral", children }: { tone?: OpsTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${TONE_BADGE[tone]}`}>
      {children}
    </span>
  );
}

/** Shared class strings so plain tables/inputs match the console look. */
export const ops = {
  tableWrap: "ops-card overflow-x-auto rounded-3xl",
  table: "w-full text-[13.5px]",
  thead: "ops-line border-b text-left text-[12px] font-normal text-muted-foreground",
  th: "whitespace-nowrap px-4 py-3.5 font-normal first:pl-5 sm:first:pl-6 last:pr-5 sm:last:pr-6",
  tr: "ops-line border-b last:border-b-0 transition hover:bg-foreground/[0.03]",
  td: "whitespace-nowrap px-4 py-3.5 first:pl-5 sm:first:pl-6 last:pr-5 sm:last:pr-6",
  input:
    "ops-input h-10 w-full rounded-2xl px-3.5 text-[13.5px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-foreground",
  btn: "ops-btn inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-foreground transition disabled:cursor-not-allowed disabled:opacity-50",
  btnPrimary:
    "inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50",
  card: "ops-card rounded-3xl",
};

/** Ops Console overview lives on the main site (jenvu.com). */
export function opsHubHref(): string {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host !== "jenvu.com" && host.endsWith(".jenvu.com")) return "https://jenvu.com/ops-x9k2-7m4n/hub";
  }
  return "/ops-x9k2-7m4n/hub";
}
