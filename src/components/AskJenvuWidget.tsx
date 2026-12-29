import { lazy, Suspense, useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import JenvuMark from "@/components/JenvuMark";

const loadAskJenvuPanel = () => import("./AskJenvuPanel");
const AskJenvuPanel = lazy(loadAskJenvuPanel);
type View = "chat" | "sales" | "live";
const HIDDEN = [/^\/(auth|sign-in)(\/|$)/, /^\/dashboard/, /^\/(jenvu-ops-x9k2|ops-x9k2-7m4n)(\/|$)/];

/** Open the assistant without loading its conversation UI on every page. */
export function openAskJenvu(view: View = "chat") {
  window.dispatchEvent(new CustomEvent("jenvu:ask", { detail: { view } }));
}

export function AskJenvuWidget() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [initialView, setInitialView] = useState<View | null>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const preload = () => { void loadAskJenvuPanel(); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(preload, { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(preload, 600);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    const open = (event: Event) => {
      const view = (event as CustomEvent<{ view?: string }>).detail?.view;
      setInitialView(view === "sales" || view === "live" ? view : "chat");
    };
    window.addEventListener("jenvu:ask", open);
    return () => window.removeEventListener("jenvu:ask", open);
  }, []);
  useEffect(() => {
    if (initialView !== null || HIDDEN.some((r) => r.test(pathname))) return;
    const onScroll = () => setCompact(window.scrollY > 240);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [initialView, pathname]);
  if (initialView !== null) {
    return (
      <Suspense fallback={null}>
        <AskJenvuPanel initialView={initialView} />
      </Suspense>
    );
  }
  if (HIDDEN.some((r) => r.test(pathname))) return null;
  return (
    <button type="button" onMouseEnter={() => void loadAskJenvuPanel()} onFocus={() => void loadAskJenvuPanel()} onClick={() => setInitialView("chat")} aria-label="Ask Jenvu"
      className={[
        "ask-jenvu-root fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-[9998] flex h-10 sm:h-14 items-center justify-center gap-2 sm:gap-2.5 rounded-xl sm:rounded-2xl ask-jenvu-launcher text-[13.5px] sm:text-[15px] font-medium",
        "shadow-none border-0 ring-0 transition-all duration-300 hover:brightness-95",
        compact ? "w-10 sm:w-14 px-0" : "px-3.5 sm:px-6",
      ].join(" ")}>
      <JenvuMark className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
      {!compact && <span className="whitespace-nowrap">Ask Jenvu</span>}
    </button>
  );
}
