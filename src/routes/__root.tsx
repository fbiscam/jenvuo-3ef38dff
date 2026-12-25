import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Toaster as SonnerToaster } from "sonner";
import { useInterfaceTheme } from "@/hooks/useInterfaceTheme";
import { AskJenvuWidget } from "@/components/AskJenvuWidget";
import { AuthUserProvider } from "@/hooks/useAuthUser";

import appCss from "../styles.css?url";
import xvfFont from "@/assets/fonts/xvf-variable.woff2.asset.json";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { installIntlGuard } from "../lib/intl-guard";
import { installDomGuard } from "../lib/dom-guard";
import { initCrossDomainSession } from "../lib/cross-domain-session";
import { applyHtmlTheme, SITE_THEME_BOOT_SCRIPT } from "../lib/site-theme";
import { OPS_EMBED_ZOOM_BOOT_SCRIPT } from "../lib/ops-zoom";

const googleAnalyticsId = import.meta.env.VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY;

// Machines with a malformed system locale (e.g. `en-US@posix`) make every
// default-locale date/number format throw and crash the page. Neutralise it
// before any component renders.
installIntlGuard();
// Ads, Google Translate and extensions move React-owned nodes; without this
// one stray node crashes the page and the visitor has to refresh.
installDomGuard();

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error: rawError, reset }: { error: unknown; reset: () => void }) {
  const error = rawError as Error;
  console.error(error);
  const router = useRouter();
  const recoveryStarted = useRef(false);
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    // Also log to our error_log table.
    (async () => {
      try {
        const { logError } = await import("../lib/error-log.functions");
        await logError({
          data: {
            message: error.message || String(error),
            stack: error.stack ?? null,
            route: typeof window !== "undefined" ? window.location.pathname : null,
            mechanism: "react_error_boundary",
            severity: "error",
            source: "client",
          },
        });
      } catch {
        /* ignore */
      }
    })();

    // Deploys can briefly leave an already-open tab pointing at an old JS
    // chunk. Recover that case automatically once instead of stranding the
    // user on the error boundary. The URL-scoped marker prevents reload loops.
    const message = `${error.name} ${error.message} ${error.stack ?? ""}`;
    const isStaleBundle =
      /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk [^ ]+ failed|ChunkLoadError/i.test(
        message,
      );
    if (isStaleBundle && !recoveryStarted.current && typeof window !== "undefined") {
      recoveryStarted.current = true;
      const recoveryKey = `jenvu:recovered:${window.location.pathname}`;
      if (window.sessionStorage.getItem(recoveryKey) !== "1") {
        window.sessionStorage.setItem(recoveryKey, "1");
        window.location.reload();
        return;
      }
    }
  }, [error]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const recoveryKey = `jenvu:recovered:${window.location.pathname}`;
    const timer = window.setTimeout(() => window.sessionStorage.removeItem(recoveryKey), 10_000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              reset();
              void router.invalidate();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "Jenvu" },
      { name: "application-name", content: "Jenvu" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1" },
      { name: "google-site-verification", content: "tbza8oQV5Q94J94ETfj9TDnV7gI8eoXIAF6q9nctPnQ" },
      { name: "google-site-verification", content: "Lfa0f5Ux6iKfjNHu9uHG-YihUZ1gKWG0tKl9gujOHoM" },
      { name: "google-adsense-account", content: "ca-pub-9179643691974639" },
      { name: "google-adsense-account", content: "ca-pub-8708842688547386" },
      { name: "google-adsense-account", content: "ca-pub-6031688799547633" },
      { title: "Jenvu: AI Trading Platform | Terminal, API & News" },
      {
        name: "description",
        content:
          "One platform. Endless market intelligence. Ask the AI, read live charts in the Terminal, follow high-impact News, check scams before you pay and connect the developer API, all in one workspace.",
      },
      { name: "author", content: "Jenvu AI" },
      { name: "theme-color", content: "#000000" },
      { property: "og:site_name", content: "Jenvu AI" },
      { property: "og:title", content: "Jenvu: AI Trading Platform | Terminal, API & News" },
      {
        property: "og:description",
        content:
          "Ask the AI, read live charts in the Terminal, follow high-impact News, check scams before you pay and connect the developer API, all in one workspace.",
      },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "en_US" },
      {
        property: "og:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/afb81f86-c6e3-4892-b81f-eb551ed99e17/id-preview-cf5425ce--06cd4260-299b-4286-8096-c43f2f596dee.lovable.app-1782731006346.png",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Jenvu: AI Trading Platform | Terminal, API & News" },
      {
        name: "twitter:description",
        content:
          "Ask the AI, read live charts in the Terminal, follow high-impact News, check scams before you pay and connect the developer API, all in one workspace.",
      },
      {
        name: "twitter:image",
        content:
          "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/afb81f86-c6e3-4892-b81f-eb551ed99e17/id-preview-cf5425ce--06cd4260-299b-4286-8096-c43f2f596dee.lovable.app-1782731006346.png",
      },
    ],
    scripts: [
      ...[
        "ca-pub-9179643691974639",
        "ca-pub-8708842688547386",
        "ca-pub-6031688799547633",
      ].map((client) => ({
        children: `window.addEventListener('load',function(){setTimeout(function(){var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}';document.head.appendChild(s)},1000)},{once:true});`,
      })),
      ...(googleAnalyticsId
        ? [
            {
              // Analytics loads after the page has finished loading so it never
              // competes with the app's own files on slow phone connections.
              children: `window.addEventListener('load',function(){var go=function(){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleAnalyticsId)}';document.head.appendChild(s)};if('requestIdleCallback' in window){requestIdleCallback(go,{timeout:3000})}else{setTimeout(go,1500)}},{once:true});`,
            },
            {
              children: `window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', ${JSON.stringify(googleAnalyticsId)});`,
            },
          ]
        : []),
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://jenvu.com/#org",
              name: "Jenvu AI",
              alternateName: "Jenvu",
              url: "https://jenvu.com",
              logo: {
                "@type": "ImageObject",
                url: "https://jenvu.com/favicon.png",
                width: 1024,
                height: 1024,
              },
              image: "https://jenvu.com/favicon.png",
            },
            {
              "@type": "WebSite",
              "@id": "https://jenvu.com/#website",
              url: "https://jenvu.com",
              name: "Jenvu AI",
              publisher: { "@id": "https://jenvu.com/#org" },
            },
          ],
        }),
      },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg?v=3" },
      { rel: "icon", type: "image/png", sizes: "512x512", href: "/favicon.png?v=3" },
      { rel: "shortcut icon", type: "image/x-icon", href: "/favicon.ico?v=3" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/favicon.png?v=3" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      // Site font is self-hosted (styles.css @font-face); preload it so the
      // first paint already uses it instead of a thin fallback.
      {
        rel: "preload",
        href: "/fonts/gsf/gsf-latin.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: xvfFont.url,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=DM+Sans:wght@400;500;600&family=Urbanist:wght@400;500;600;700&family=Sora:wght@400;500;600&family=Roboto+Mono:wght@500&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning: the theme boot script adds `.dark` to <html>
    // before React hydrates.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SITE_THEME_BOOT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: OPS_EMBED_ZOOM_BOOT_SCRIPT }} />
        <HeadContent />
      </head>

      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const JENVU_HOSTS = ["jenvu.com", "auth.jenvu.com", "dash.jenvu.com", "support.jenvu.com", "leads.jenvu.com", "blogs.jenvu.com", "status.jenvu.com"];

function RootComponent() {
  // Share the auth session across jenvu.com subdomains so a signed-in user
  // stays signed in on dash/support/blogs/leads.
  useEffect(() => {
    initCrossDomainSession();
  }, []);

  const isDashboard = useRouterState({ select: (s) => s.location.pathname.startsWith("/dashboard") });

  // Fast cross-subdomain navigation: warm connections, prefetch on hover,
  // and skip the in-app router for links to another jenvu host.
  useEffect(() => {
    const here = window.location.hostname;
    if (!here.endsWith("jenvu.com")) return;
    for (const h of JENVU_HOSTS) {
      if (h === here) continue;
      const l = document.createElement("link");
      l.rel = "preconnect";
      l.href = `https://${h}`;
      document.head.appendChild(l);
    }
    const prefetched = new Set<string>();
    const crossAnchor = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank") return null;
      try {
        const u = new URL(a.href);
        return u.hostname !== here && JENVU_HOSTS.includes(u.hostname) ? u : null;
      } catch { return null; }
    };
    const onHover = (e: Event) => {
      const u = crossAnchor(e);
      if (!u || prefetched.has(u.href)) return;
      prefetched.add(u.href);
      const l = document.createElement("link");
      l.rel = "prefetch";
      l.href = u.href;
      document.head.appendChild(l);
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const u = crossAnchor(e);
      if (!u) return;
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(u.href);
    };
    document.addEventListener("pointerover", onHover, true);
    document.addEventListener("touchstart", onHover, { capture: true, passive: true });
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerover", onHover, true);
      document.removeEventListener("touchstart", onHover, true);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  const { queryClient } = Route.useRouteContext();

  useEffect(() => {
    // Native (Capacitor) bootstrap: status bar + hide splash. No-op on web.
    import("../lib/native/bootstrap").then((m) => m.bootstrapNative()).catch(() => {});
  }, []);

  // Global runtime error capture → error_log table.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let recent = new Map<string, number>();
    const report = async (
      message: string,
      stack: string | undefined,
      mechanism: "onerror" | "unhandledrejection",
    ) => {
      try {
        // Dedupe identical errors within 5s to avoid spamming the log.
        const key = mechanism + "|" + message.slice(0, 200);
        const now = Date.now();
        const last = recent.get(key) ?? 0;
        if (now - last < 5000) return;
        recent.set(key, now);
        if (recent.size > 50) recent = new Map(Array.from(recent.entries()).slice(-25));

        // Skip noise: extension errors, resize observers, network aborts.
        if (/ResizeObserver|Non-Error promise rejection|AbortError|Load failed/i.test(message))
          return;

        const { logError } = await import("../lib/error-log.functions");
        await logError({
          data: {
            message,
            stack: stack ?? null,
            route: window.location.pathname + window.location.search,
            mechanism,
            severity: "error",
            source: "client",
          },
        });
      } catch {
        /* never let logging fail */
      }
    };

    const onErr = (e: ErrorEvent) => {
      const msg = e.message || String(e.error || "unknown");
      const stack = e.error instanceof Error ? e.error.stack : undefined;
      void report(msg, stack, "onerror");
    };
    const onRej = (e: PromiseRejectionEvent) => {
      const reason: any = e.reason;
      const msg =
        reason instanceof Error ? reason.message : String(reason ?? "unhandled rejection");
      const stack = reason instanceof Error ? reason.stack : undefined;
      void report(msg, stack, "unhandledrejection");
    };
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => {
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthUserProvider>
      <NavigationTheme />
      <NavigationProgress />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <div className={isDashboard ? "contents" : "jenvu-public-scale"}>
        <Outlet />
      </div>
      {/* <PwaTabBar /> disabled */}
      <div className="hide-in-pwa">
        <AskJenvuWidget />
      </div>

      <GlobalNotifications />
      </AuthUserProvider>
    </QueryClientProvider>
  );
}

function NavigationTheme() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    applyHtmlTheme(pathname);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.querySelectorAll<HTMLElement>(".nova-main, .settings-page, .dashboard-scroll").forEach(el => el.scrollTo({ top: 0, left: 0, behavior: "instant" }));
  }, [pathname]);
  return null;
}

const GlobalNotifications = memo(function GlobalNotifications() {
  const interfaceTheme = useInterfaceTheme();
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return (
      <SonnerToaster
        theme={interfaceTheme}
        className={`jenvu-notifications ${interfaceTheme === "dark" ? "dark" : ""}`}
        closeButton
        duration={2000}
        icons={{
          success: (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
              <svg viewBox="0 0 24 24" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg>
            </span>
          ),
          warning: (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold leading-none text-white">!</span>
          ),
          info: (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-foreground text-[10px] font-bold leading-none text-background">i</span>
          ),
        }}
        position={isMobile ? "bottom-center" : "top-right"}
        offset={isMobile ? 24 : 96}
        toastOptions={{
          style: {
            background: "var(--background)",
            color: "var(--foreground)",
            border: "1px solid var(--border)",
            borderRadius: "18px",
            boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
            padding: "14px 18px",
            fontSize: "13px",
            minHeight: "0",
            gap: "8px",
            whiteSpace: "normal",
            width: "min(92vw, 380px)",
            maxWidth: "min(92vw, 520px)",
          },
        }}
      />
  );
});

function NavigationProgress() {
  const pending = useRouterState({ select: (s) => s.status === "pending" });
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!pending) { setVisible(false); return; }
    const id = window.setTimeout(() => setVisible(true), 150);
    return () => window.clearTimeout(id);
  }, [pending]);
  return visible ? <div role="progressbar" aria-label="Loading page" className="pointer-events-none fixed inset-x-0 top-0 z-[10000] h-0.5 bg-foreground/70" /> : null;
}
