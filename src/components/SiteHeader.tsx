import * as React from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { openAskJenvu } from "@/components/AskJenvuWidget";
import HeaderSearch from "@/components/HeaderSearch";
import JenvuMark from "@/components/JenvuMark";
import { JxFace } from "@/components/jxbot/JxBotFeatures";
import { useAuthUser } from "@/hooks/useAuthUser";
import { useIsMobile } from "@/hooks/use-mobile";
import { supabase } from "@/integrations/supabase/client";
import { readCachedAvatar, writeCachedAvatar, AVATAR_TTL_SECONDS } from "@/lib/avatar-cache";
import { getDefaultAvatar } from "@/lib/default-avatar";
import { signOutAndRedirect } from "@/lib/cross-domain-session";

/** Current page shares the Contact Sales surface in both themes. */
const ACTIVE = { className: "!bg-gc-pill !text-foreground" };

const MONO = "font-sans";

/** Resources menu items (desktop dropdown + phone menu). */
const RESOURCES = [
  { to: "/insights", label: "Blog" },
  { to: "/help", label: "Support" },
  { to: "/contact", label: "Contact" },
] as const;

/** The homepage header, shared by every public page so the menu is identical everywhere. */
export default function SiteHeader() {
  const { user: authUser } = useAuthUser();
  const isMobile = useIsMobile();
  const isAuthed = !!authUser;
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [tryOpen, setTryOpen] = React.useState(false);
  const [resOpen, setResOpen] = React.useState(false);
  const closeSearch = React.useCallback(() => setSearchOpen(false), []);
  React.useEffect(() => {
    if (isMobile) setSearchOpen(false);
  }, [isMobile]);
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!authUser) { setAvatarUrl(null); return; }
    let cancelled = false;
    setAvatarUrl(readCachedAvatar() || getDefaultAvatar(authUser.email || authUser.id));
    void supabase.from("profiles").select("avatar_url").eq("id", authUser.id).maybeSingle().then(async ({ data }) => {
      const path = (data as { avatar_url?: string | null } | null)?.avatar_url;
      if (cancelled || !path) return;
      const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(path, AVATAR_TTL_SECONDS);
      if (!cancelled && signed?.signedUrl) { setAvatarUrl(signed.signedUrl); writeCachedAvatar(signed.signedUrl); }
    });
    return () => { cancelled = true; };
  }, [authUser]);
  React.useEffect(() => {
    if (mobileMenuOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prev; };
    }
  }, [mobileMenuOpen]);
  // x.ai-style divider: no line at the top of the page, a thin full-width line once the page scrolls.
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <>
      <header className={`jenvu-home-header sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm`}>
        <div className="site-edge relative flex h-[66px] items-center gap-3 lg:gap-6">
          {/* Divider limited to the content edges so it lines up with the page sections. */}
          <span
            aria-hidden
            className={`pointer-events-none absolute bottom-0 inset-x-[calc(1.5rem*var(--edge-k,1))] h-px bg-border transition-opacity duration-200 ${scrolled ? "opacity-100" : "opacity-0"}`}
          />
          <Link to="/" aria-label="Jenvu home" className="flex shrink-0 items-center gap-2.5">
            <JenvuMark className="h-7 w-7 shrink-0 text-foreground" />

          </Link>

          {searchOpen && !isMobile ? (
            <div className="absolute inset-x-0 top-full min-w-0 bg-background px-6 pb-3 md:static md:flex md:flex-1 md:bg-transparent md:p-0 lg:max-w-[520px]"><HeaderSearch onClose={closeSearch} /></div>
          ) : (
          <nav className="hidden min-w-0 items-center justify-start gap-0.5 whitespace-nowrap text-[14px] text-foreground lg:flex [&>a]:rounded-none [&>a]:px-3 [&>a]:py-2 [&>a:hover]:bg-muted [&>a:hover]:text-foreground">
            <Link to="/about" activeProps={ACTIVE}>About</Link>
            <Link to="/docs" activeProps={ACTIVE}>Docs</Link>
            <Link to="/status" activeProps={ACTIVE}>Status</Link>
            <div className="relative" onMouseLeave={() => setResOpen(false)}>
              <button
                type="button"
                aria-expanded={resOpen}
                aria-haspopup="menu"
                onClick={() => setResOpen((v) => !v)}
                onMouseEnter={() => setResOpen(true)}
                className={`inline-flex items-center gap-1 rounded-none px-3 py-2 hover:bg-muted hover:text-foreground ${resOpen ? "bg-muted text-foreground" : ""}`}
              >
                Resources <ChevronDown className={`h-3.5 w-3.5 transition-transform ${resOpen ? "rotate-180" : ""}`} />
              </button>
              {resOpen && (
                <div role="menu" className="absolute left-0 top-full z-50 pt-2">
                  <div className="w-52 rounded-none border border-border bg-background p-2 text-[14px] shadow-lg">
                    {RESOURCES.map((it) => (
                      <Link key={it.label} to={it.to} role="menuitem" onClick={() => setResOpen(false)} className="flex items-center rounded-none px-3 py-2.5 text-foreground hover:bg-muted">
                        {it.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <Link to="/platform" activeProps={ACTIVE}>API Platform</Link>
            <Link to="/jx-bot" activeProps={ACTIVE} className="inline-flex items-center gap-2"><JxFace className="size-5" motion="roam"/>JX Bot</Link>
            <Link to="/pricing" activeProps={ACTIVE}>Pricing</Link>
          </nav>
          )}

          <div className="site-header-actions ml-auto flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" tabIndex={searchOpen ? -1 : 0} aria-hidden={searchOpen} className={`order-1 hidden h-10 w-10 items-center justify-center rounded-none text-foreground hover:bg-muted md:inline-flex ${searchOpen ? "invisible" : ""}`}>
              <Search className="h-5 w-5" />
            </button>
            <div className={`h-10 w-10 shrink-0 items-center justify-center ${isAuthed ? "order-4 flex" : "order-0 hidden sm:flex"}`} data-testid="header-account-slot">
            {isAuthed ? (
              <Link
                to="/dashboard/profile"
                aria-label="Account settings"
                title="Account settings"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-border hover:ring-2 hover:ring-foreground/30"
              >
                {avatarUrl && (
                  <img
                    src={avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                    // A dead photo link falls back to the default NFT picture, never a broken image.
                    onError={() => {
                      const fallback = getDefaultAvatar(authUser?.email || authUser?.id);
                      if (avatarUrl !== fallback) { writeCachedAvatar(null); setAvatarUrl(fallback); }
                    }}
                  />
                )}
              </Link>
            ) : null}
            </div>
            <button
              type="button"
              onClick={() => openAskJenvu("sales")}
              className="order-2 inline-flex h-10 items-center justify-center whitespace-nowrap rounded-none bg-gc-pill px-4 text-[14px] font-medium text-foreground hover:brightness-95"
            >
              Contact Sales
            </button>
            <div className="relative order-3 hidden sm:block" onMouseLeave={() => setTryOpen(false)}>
              {/* Split button: signed out the left part is "Sign in";
                  signed in it reads "Try Jenvu" and opens the menu. The arrow always opens the menu. */}
              <div className="site-pill inline-flex h-10 w-[126px] items-stretch overflow-hidden rounded-none bg-foreground text-[14px] font-medium text-background">
                {isAuthed ? (
                  <button
                    type="button"
                    aria-expanded={tryOpen}
                    aria-haspopup="menu"
                    onClick={() => setTryOpen((v) => !v)}
                    onMouseEnter={() => setTryOpen(true)}
                    className="flex flex-1 items-center justify-center whitespace-nowrap pl-3 pr-2 hover:opacity-90"
                  >
                    Try Jenvu
                  </button>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setTryOpen(false)}
                    className="flex flex-1 items-center justify-center whitespace-nowrap pl-3 pr-2 hover:opacity-90"
                  >
                    Sign in
                  </Link>
                )}
                <button
                  type="button"
                  aria-label="More ways to try Jenvu"
                  aria-expanded={tryOpen}
                  aria-haspopup="menu"
                  onClick={() => setTryOpen((v) => !v)}
                  onMouseEnter={() => setTryOpen(true)}
                  className="flex items-center border-l border-background/20 pl-2.5 pr-3 hover:opacity-90"
                >
                  <ChevronDown className={`h-4 w-4 transition-transform ${tryOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
              {tryOpen && (
                <div role="menu" className="absolute right-0 top-full z-50 pt-2">
                  <div className="w-56 rounded-none border border-border bg-background p-2 text-[14px] shadow-lg">
                    {[
                      { to: isAuthed ? "/dashboard" : "/auth", label: "Dashboard" },
                      { to: "/dashboard/terminal", label: "Jenvu Terminal" },
                      { to: "/models", label: "AI models" },
                      { to: "/platform", label: "API Platform" },
                      { to: "/jx-bot", label: "JX Bot" },
                      { to: "/download", label: "Download app" },
                    ].map((it) => (
                      <Link key={it.label} to={it.to} role="menuitem" onClick={() => setTryOpen(false)} className="flex items-center justify-between rounded-none px-3 py-2.5 text-foreground hover:bg-muted">
                        <span className="inline-flex items-center gap-2">{it.to === "/jx-bot" && <JxFace className="size-5" motion="roam"/>}{it.label}</span> <span className="text-[11px] text-muted-foreground">↗</span>
                      </Link>
                    ))}
                    {isAuthed && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => { setTryOpen(false); void signOutAndRedirect("/"); }}
                        className="mt-1 flex w-full items-center rounded-none border-t border-border px-3 py-2.5 text-left text-foreground hover:bg-muted"
                      >
                        Sign out
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
              className="order-5 ml-1 inline-flex h-10 w-10 items-center justify-center rounded-none text-foreground hover:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="absolute inset-x-0 top-0 bg-background border-b border-border shadow-lg">
            <div className="flex items-center justify-between px-5 py-3">
              <Link to="/" onClick={() => setMobileMenuOpen(false)} aria-label="Jenvu home" className="flex items-center gap-2.5">
                <JenvuMark className="h-7 w-7 text-foreground" />

              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-border bg-background text-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex flex-col px-3 pb-4 pt-1 text-[15px] text-foreground">
              {[
                { to: "/about", label: "About" },
                { to: "/docs", label: "Docs" },
                { to: "/status", label: "Status" },
                { to: "/platform", label: "Platform" },
                { to: "/jx-bot", label: "JX Bot" },
                { to: "/pricing", label: "Pricing" },
                ...RESOURCES,
              ].map((it) => (

                <Link
                  key={it.to}
                  to={it.to}
                  activeProps={ACTIVE}
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-2 rounded-none px-3 py-3 hover:bg-muted"
                >
                  {it.to === "/jx-bot" && <JxFace className="size-5" motion="roam"/>}{it.label}
                </Link>
              ))}
              {isAuthed ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mx-3 mt-3 inline-flex items-center justify-center rounded-none border border-border bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Dashboard
                  <span className={`${MONO} text-[10px] opacity-70 ml-1.5`}>↗</span>
                </Link>
              ) : null}
              {isAuthed ? (
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); void signOutAndRedirect("/"); }}
                  className="mx-3 mt-2 inline-flex items-center justify-center rounded-none px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  Sign out
                </button>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 px-3">
                  <Link
                    to="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center rounded-none border border-border bg-background px-3 py-2 text-sm text-foreground hover:bg-muted"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/pricing"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex items-center justify-center rounded-none bg-foreground px-3 py-2 text-sm font-medium text-background hover:opacity-90"
                  >
                    View pricing
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
