import { signOutAndRedirect } from "@/lib/cross-domain-session";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode, createElement } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { authenticatorStepPending } from "@/lib/second-step-client";

async function checkMfaPending(): Promise<boolean> {
  try {
    return await authenticatorStepPending();
  } catch {
    return false;
  }
}

const AuthUserContext = createContext<{ user: User | null; loading: boolean; mfaPending: boolean; rawUser: User | null }>({ user: null, loading: true, mfaPending: false, rawUser: null });

export function AuthUserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mfaPending, setMfaPending] = useState(false);

  useEffect(() => {
    let alive = true;
    let revision = 0;

    async function refresh(session: { user: User } | null) {
      if (!alive) return;
      const current = ++revision;
      if (!session?.user) {
        setUser(null);
        setMfaPending(false);
        setLoading(false);
        return;
      }
      const pending = await checkMfaPending();
      if (!alive || current !== revision) return;
      if (!pending) {
        try {
          const { data } = await supabase.auth.getSession();
          if (!data.session) return;
          const response = await fetch("/api/account-session", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
          if (!response.ok) throw new Error("Session check unavailable");
          const result = await response.json() as { allowed: boolean | null };
          if (result.allowed === false) { await signOutAndRedirect(); return; }
        } catch (error) {
          if (error instanceof Error && /SESSION_REPLACED|session was replaced/.test(error.message)) { await signOutAndRedirect(); return; }
          // A failed network check is not proof of revocation.
        }
      }
      if (!alive || current !== revision) return;
      setMfaPending(pending);
      setUser(session.user);
      setLoading(false);
    }

    supabase.auth.getSession().then(({ data }) => {
      if (revision === 0) void refresh(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((evt, session) => {
      if (evt === "SIGNED_OUT") {
        if (!alive) return;
        ++revision;
        setUser(null);
        setMfaPending(false);
        setLoading(false);
        return;
      }
      if (
        evt !== "SIGNED_IN" &&
        evt !== "USER_UPDATED" &&
        evt !== "INITIAL_SESSION" &&
        evt !== "TOKEN_REFRESHED" &&
        evt !== "MFA_CHALLENGE_VERIFIED"
      )
        return;
      // Keep auth SDK work outside its synchronous event callback.
      const eventRevision = ++revision;
      queueMicrotask(() => {
        if (alive && revision === eventRevision) void refresh(session);
      });
    });
    const checkOnReturn = () => {
      if (document.visibilityState === "visible") void supabase.auth.getSession().then(({ data }) => refresh(data.session));
    };
    window.addEventListener("focus", checkOnReturn);
    document.addEventListener("visibilitychange", checkOnReturn);
    const timer = window.setInterval(checkOnReturn, 30_000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", checkOnReturn);
      document.removeEventListener("visibilitychange", checkOnReturn);
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Treat MFA-pending sessions as signed-out for UI purposes: the user
  // hasn't completed the 2FA step yet, so header should not show Dashboard/Launch.
  const effectiveUser = mfaPending ? null : user;
  const value = useMemo(() => ({ user: effectiveUser, loading, mfaPending, rawUser: user }), [effectiveUser, loading, mfaPending, user]);
  return createElement(AuthUserContext.Provider, { value }, children);
}

export function useAuthUser() {
  return useContext(AuthUserContext);
}
