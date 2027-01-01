/**
 * URL rewriting across Jenvu's canonical section domains.
 *
 * Goals:
 *  - Dashboard home at dash.jenvu.com/overview; child pages at dash.jenvu.com/<page> (payment at /payment).
 *  - Serve sign-in at auth.jenvu.com/sign-in.
 *  - Mount blog and support route trees on their section hosts.
 *  - Send global public pages such as Contact and Download to jenvu.com.
 *
 * Server redirects canonicalize incoming addresses; router rewrites retain the
 * existing internal route tree without exposing implementation prefixes.
 */

const ROOT_DOMAIN = "jenvu.com";
const AUTH_HOST = `auth.${ROOT_DOMAIN}`;
const TERMINAL_HOST = `terminal.${ROOT_DOMAIN}`;
const TERMINAL_PATH = "/dashboard/terminal";

function isTerminalPath(path: string): boolean {
  return path === "/terminal" || path === "/terminal/" || path === TERMINAL_PATH || path === `${TERMINAL_PATH}/`;
}

const SUBDOMAIN_SECTIONS: Record<string, string> = {
  dash: "/dashboard",
  blogs: "/insights",
  support: "/help",
  status: "/status",
};

// Legacy top-level dashboard children that redirect under /dashboard.
const DASHBOARD_CHILDREN = new Set([
  "personal-intelligence",
  "task-settings",
  "browser",
  "public-links",
  "assistant-help",
  "images",
  "students",
  "code",
  "alerts",
  "analytics",
  "billing",
  "documents",
  "api",
  "journal",
  "pay",
  "terminal",
  "notifications",
  "profile",
  "referrals",
  "risk",
  "security",
  "settings",
  "usage",
  "bot-usage",
  "botlist",
  "workspace",
  "extension",
  "models",
  "chat",
  "news",
  "calendar",
]);

/** Internal dashboard path -> clean dash.jenvu.com path. */
export function dashExternal(p: string): string {
  if (p === "/dashboard/jx-bot" || p === "/dashboard/jx-bot/") return "/botlist";
  if (p === "/dashboard" || p === "/dashboard/") return "/overview";
  if (p === "/dashboard/pay") return "/payment";
  if (p.startsWith("/dashboard/")) {
    const rest = p.slice("/dashboard".length);
    const first = rest.split("/").filter(Boolean)[0];
    if (first === "admin" || DASHBOARD_CHILDREN.has(first)) return rest;
  }
  return p;
}

/** Clean dash.jenvu.com path -> internal dashboard path, or null. */
export function dashInternal(p: string): string | null {
  if (p === "/botlist" || p === "/botlist/") return "/dashboard/jx-bot";
  if (p === "/" || p === "" || p === "/overview") return "/dashboard";
  if (p === "/payment") return "/dashboard/pay";
  const first = p.split("/").filter(Boolean)[0];
  if (first === "admin" || (first && DASHBOARD_CHILDREN.has(first))) return `/dashboard${p}`;
  return null;
}

/** Paths that must never be rewritten or redirected (server endpoints, assets, RPC). */
function isReserved(pathname: string): boolean {
  return (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/lovable/") ||
    pathname.startsWith("/email/") ||
    pathname.startsWith("/_serverFn") ||
    pathname.startsWith("/_build/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/@") ||
    /\.[a-z0-9]{2,5}$/i.test(pathname)
  );
}

function isApex(host: string): boolean {
  return host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`;
}

// The trading dashboard is hosted directly on the dash subdomain.
function isDash(host: string): boolean {
  return host === `dash.${ROOT_DOMAIN}`;
}

// Subdomains that host a section directly:
//   blogs.jenvu.com   -> /insights (blog)
//   support.jenvu.com -> /help (help centre)
const SECTION_HOSTS: Record<string, string> = {
  [`blogs.${ROOT_DOMAIN}`]: "/insights",
  [`support.${ROOT_DOMAIN}`]: "/help",
  [`status.${ROOT_DOMAIN}`]: "/status",
};

// Internal path prefix -> the subdomain that hosts it. Used to send users to
// the right host when they navigate across sections (e.g. dashboard -> help).
const PATH_HOSTS: Array<[prefix: string, host: string]> = [
  [TERMINAL_PATH, TERMINAL_HOST],
  ["/dashboard", `dash.${ROOT_DOMAIN}`],
  ["/help", `support.${ROOT_DOMAIN}`],
  ["/insights", `blogs.${ROOT_DOMAIN}`],
  ["/status", `status.${ROOT_DOMAIN}`],
];

/** Host that should serve this internal path, or null if it stays put. */
function hostForPath(pathname: string): { host: string; prefix: string } | null {
  for (const [prefix, host] of PATH_HOSTS) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return { host, prefix };
    }
  }
  return null;
}

/** True for every host we manage (apex, www, dash, section subdomains). */
function isManagedHost(host: string): boolean {
  return isApex(host) || isDash(host) || host === AUTH_HOST || host === TERMINAL_HOST || Boolean(SECTION_HOSTS[host]);
}

// Global pages that live on every host as-is (never section-prefixed on
// subdomains): sign-in, signup/apply, pricing, legal, etc.
// Every top-level public page must be listed here, otherwise a section host
// (e.g. support.jenvu.com/docs) prefixes it into that section and 404s.
export const GLOBAL_PATHS = new Set([
  "share",
  "signals",
  "about",
  "ai-engine",
  "products",
  "status",
  "app",
  "auth",
  "broadcasts",
  "cancellation",
  "confirm-email-change",
  "contact",
  "development",
  "disclaimer",
  "docs",
  "download",
  "founding",
  "founder",
  "jx-bot",
  "killzones",
  "llm",
  "models",
  "platform",
  "pricing",
  "privacy",
  "refund",
  "scam-check",
  "scam-protection",
  "scam-tool",
  "search",
  "strategies",
  "terms",
  "reset-password",
  "jenvu-ops-x9k2",
  "ops-x9k2-7m4n",
]);

function isGlobalPath(pathname: string): boolean {
  const first = pathname.split("/").filter(Boolean)[0];
  return Boolean(first && GLOBAL_PATHS.has(first));
}

/**
 * Server-level redirect target.
 *
 * Canonicalizes managed hosts while preserving query strings and hashes.
 */
export function apexRedirectTarget(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  const p = url.pathname;
  if (isReserved(p)) return null;

  // Terminal is a single-page section; legacy addresses converge in one hop.
  if (isManagedHost(host) && isTerminalPath(p)) {
    const next = new URL(url);
    next.hostname = TERMINAL_HOST;
    next.pathname = "/";
    return next.toString();
  }
  if (host === TERMINAL_HOST) {
    if (p === "/") return null;
    const next = new URL(url);
    const dashboardPath = dashInternal(p);
    const target = hostForPath(p);
    if (p === "/auth" || p === "/sign-in") {
      next.hostname = AUTH_HOST;
      next.pathname = "/sign-in";
    } else if (dashboardPath && !isGlobalPath(p)) {
      next.hostname = `dash.${ROOT_DOMAIN}`;
      next.pathname = dashExternal(dashboardPath);
    } else if (target) {
      next.hostname = target.host;
      next.pathname = target.prefix === "/dashboard" ? dashExternal(p) : p === target.prefix ? "/" : p.slice(target.prefix.length);
    } else {
      next.hostname = ROOT_DOMAIN;
    }
    return next.toString();
  }

  if (p === '/ai-engine' && isManagedHost(host)) {
    const next = new URL(url); next.hostname = ROOT_DOMAIN; next.pathname = '/products'; return next.toString();
  }
  if (host === `status.${ROOT_DOMAIN}` && p === '/status') {
    const next = new URL(url); next.pathname = '/'; return next.toString();
  }

  // Normalize www to the apex host.
  if (host === `www.${ROOT_DOMAIN}`) {
    if (isReserved(p)) return null;
    const next = new URL(url);
    next.hostname = ROOT_DOMAIN;
    return next.toString();
  }

  if (host === AUTH_HOST) {
    if (p === "/auth") {
      const next = new URL(url);
      next.pathname = "/sign-in";
      return next.toString();
    }
    if (p === "/") {
      const next = new URL(url);
      next.pathname = "/sign-in";
      return next.toString();
    }
    if (p === "/sign-in") return null;
    const next = new URL(url);
    next.hostname = ROOT_DOMAIN;
    return next.toString();
  }

  if (host !== ROOT_DOMAIN && host.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = host.slice(0, host.length - `.${ROOT_DOMAIN}`.length);
    if (sub.includes(".")) return null;
    // The Leads tool was removed: its old subdomain goes to the homepage.
    if (sub === "leads") return `https://${ROOT_DOMAIN}/`;
    // dash/blogs/leads/support subdomains host their sections directly —
    // but a path belonging to another section goes to that section's host
    // (e.g. dash.jenvu.com/help -> support.jenvu.com/).
    if (sub === "dash" || SECTION_HOSTS[host]) {
      if (isGlobalPath(p) && !(sub === "dash" && dashInternal(p))) {
        const next = new URL(url);
        const sectionTarget = hostForPath(p);
        if (sectionTarget) {
          next.hostname = sectionTarget.host;
          next.pathname = p === sectionTarget.prefix ? '/' : p.slice(sectionTarget.prefix.length);
        } else if (p === "/auth") {
          next.hostname = AUTH_HOST;
          next.pathname = "/sign-in";
        } else {
          next.hostname = ROOT_DOMAIN;
        }
        return next.toString();
      }
      const target = hostForPath(p);
      if (target && target.host !== host) {
        const next = new URL(url);
        next.hostname = target.host;
        next.pathname =
          p === target.prefix ? "/" : p.slice(target.prefix.length);
        return next.toString();
      }
      if (sub === "dash") {
        let want: string | null = null;
        if (p === "/") want = "/overview";
        else if (p === "/pay") want = "/payment";
        else if (p === "/dashboard" || p.startsWith("/dashboard/")) want = dashExternal(p);
        if (want && want !== p) {
          const next = new URL(url);
          next.pathname = want;
          return next.toString();
        }
      }
      return null;
    }
    const section = SUBDOMAIN_SECTIONS[sub];
    if (!section) return null;
    const next = new URL(url);
    next.hostname = ROOT_DOMAIN;
    // For the dash section, the dashboard child pages are exposed at the root.
    if (section === "/dashboard") {
      next.pathname = p === "/" ? "/dashboard" : p;
    } else {
      next.pathname = p === "/" ? section : `${section}${p}`;
    }
    return next.toString();
  }


  // Cross-section navigation: if the path belongs to a section hosted on
  // another subdomain (e.g. dash.jenvu.com/help), send it to that host.
  if (isManagedHost(host)) {
    const target = hostForPath(p);
    if (target && target.host !== host) {
      const next = new URL(url);
      next.hostname = target.host;
      next.pathname = target.prefix === "/dashboard"
        ? dashExternal(p)
        : p === target.prefix
          ? "/"
          : p.slice(target.prefix.length);
      return next.toString();
    }
  }

  if (isApex(host) && p === "/auth") {
    const next = new URL(url);
    next.hostname = AUTH_HOST;
    next.pathname = "/sign-in";
    return next.toString();
  }

  // 2. Apex domain: the dashboard lives on dash.jenvu.com — send every
  // dashboard URL there (jenvu.com/dashboard/billing -> dash.jenvu.com/dashboard/billing).
  if (isApex(host)) {
    const segments = p.split("/").filter(Boolean);
    const dashHost = `dash.${ROOT_DOMAIN}`;

    // /dashboard and /dashboard/*
    if (segments[0] === "dashboard") {
      const next = new URL(url);
      next.hostname = dashHost;
      next.pathname = dashExternal(p);
      return next.toString();
    }

    // Clean dashboard child URLs: /alerts, /billing, /admin/*
    if (segments.length >= 1) {
      const child = segments[0];
      if (child === "admin" || (DASHBOARD_CHILDREN.has(child) && !isGlobalPath(p))) {
        const next = new URL(url);
        next.hostname = dashHost;
        next.pathname = p;
        return next.toString();
      }
    }
  }

  return null;
}

/**
 * External address-bar URL -> internal router URL.
 *
 * On the apex domain, map clean URLs back to the internal route tree.
 */
export function rewriteInput(url: URL): URL | undefined {
  const host = url.hostname.toLowerCase();
  if (!isManagedHost(host)) return undefined;
  const p = url.pathname;
  if (isReserved(p)) return undefined;

  if (host === TERMINAL_HOST && (p === "/" || isTerminalPath(p))) {
    const next = new URL(url);
    next.pathname = TERMINAL_PATH;
    return next;
  }

  if (host === AUTH_HOST && (p === "/" || p === "/sign-in")) {
    const next = new URL(url);
    next.pathname = "/auth";
    return next;
  }

  // Section subdomains: blogs.jenvu.com/ -> /insights,
  // support.jenvu.com/getting-started -> /help/getting-started, etc.
  const section = SECTION_HOSTS[host];
  if (section) {
    if (p === "/" || p === "") {
      const next = new URL(url);
      next.pathname = section;
      return next;
    }
    // Global pages (auth, founding, pricing, ...) resolve as-is on every host.
    if (isGlobalPath(p)) return undefined;
    if (p !== section && !p.startsWith(`${section}/`)) {
      const next = new URL(url);
      next.pathname = `${section}${p}`;
      return next;
    }
    return undefined;
  }

  // On the dash subdomain the dashboard lives at the root:
  // dash.jenvu.com/ -> /dashboard, dash.jenvu.com/alerts -> /dashboard/alerts
  if (isDash(host)) {
    const internal = dashInternal(p);
    if (internal) {
      const next = new URL(url);
      next.pathname = internal;
      return next;
    }
    return undefined;
  }

  // Admin paths: /admin/* -> /dashboard/admin/*
  if (p === "/admin" || p.startsWith("/admin/")) {
    const next = new URL(url);
    next.pathname = `/dashboard${p}`;
    return next;
  }

  // Dashboard child paths: /alerts -> /dashboard/alerts
  const segments = p.split("/").filter(Boolean);
  if (segments.length === 1 && DASHBOARD_CHILDREN.has(segments[0]) && !isGlobalPath(p)) {
    const next = new URL(url);
    next.pathname = `/dashboard/${segments[0]}`;
    return next;
  }

  return undefined;
}

/**
 * Internal router URL -> external address-bar URL.
 *
 * Keeps canonical section hosts visible while the internal route tree resolves.
 */
export function rewriteOutput(url: URL): URL | undefined {
  const host = url.hostname.toLowerCase();
  if (!isManagedHost(host)) return undefined;
  const p = url.pathname;
  if (isReserved(p)) return undefined;

  if (isTerminalPath(p)) {
    const next = new URL(url);
    next.hostname = TERMINAL_HOST;
    next.pathname = "/";
    return next;
  }

  if (p === "/auth") {
    const next = new URL(url);
    next.hostname = AUTH_HOST;
    next.pathname = "/sign-in";
    return next;
  }

  if (host === AUTH_HOST && p !== "/auth") {
    const next = new URL(url);
    next.hostname = ROOT_DOMAIN;
    return next;
  }

  if (host === TERMINAL_HOST) {
    if (p === "/") return undefined;
    const destination = apexRedirectTarget(url);
    return destination ? new URL(destination) : undefined;
  }

  // Cross-section navigation: links to a section hosted on another subdomain
  // point at that host with the prefix stripped (e.g. on dash.jenvu.com,
  // /help/getting-started -> support.jenvu.com/getting-started).
  const target = hostForPath(p);
  if (target && target.host !== host) {
    const next = new URL(url);
    next.hostname = target.host;
    next.pathname = target.prefix === "/dashboard"
      ? dashExternal(p)
      : p === target.prefix
        ? "/"
        : p.slice(target.prefix.length);
    return next;
  }

  if (isDash(host) && (p === "/dashboard" || p.startsWith("/dashboard/"))) {
    const ext = dashExternal(p);
    if (ext === p) return undefined;
    const next = new URL(url);
    next.pathname = ext;
    return next;
  }

  // Section subdomains: strip the section prefix so the address bar stays
  // clean — /insights/my-post -> blogs.jenvu.com/my-post
  const section = SECTION_HOSTS[host];
  if (section) {
    if (p === section) {
      const next = new URL(url); next.pathname = '/'; return next;
    }
    if (isGlobalPath(p) || p === "/") {
      const next = new URL(url);
      next.hostname = ROOT_DOMAIN;
      return next;
    }
    if (p === section) {
      const next = new URL(url);
      next.pathname = "/";
      return next;
    }
    if (p.startsWith(`${section}/`)) {
      const next = new URL(url);
      next.pathname = p.slice(section.length);
      return next;
    }
    return undefined;
  }

  // On the apex domain, dashboard links point at the dash subdomain.
  if (isApex(host) && (p === "/dashboard" || p.startsWith("/dashboard/"))) {
    const next = new URL(url);
    next.hostname = `dash.${ROOT_DOMAIN}`;
    next.pathname = dashExternal(p);
    return next;
  }

  return undefined;
}
