import { useEffect, useState } from "react";
import { readSiteTheme, SITE_THEME_EVENT, type SiteTheme } from "@/lib/site-theme";

/** Portals live outside the dashboard wrapper; follow its actual displayed theme. */
export function useInterfaceTheme(): SiteTheme {
  const [theme, setTheme] = useState<SiteTheme>("light");
  useEffect(() => {
    const update = () => {
      const dashboard = document.querySelector(".revival-dashboard");
      setTheme(dashboard
        ? dashboard.classList.contains("dark") ? "dark" : "light"
        : readSiteTheme() ?? "dark");
    };
    update();
    // Charts and streamed replies mutate many nodes per frame. Read theme once.
    let frame: number | null = null;
    const observer = new MutationObserver(() => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(() => { frame = null; update(); });
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener(SITE_THEME_EVENT, update);
    return () => { observer.disconnect(); if (frame !== null) window.cancelAnimationFrame(frame); window.removeEventListener(SITE_THEME_EVENT, update); };
  }, []);
  return theme;
}