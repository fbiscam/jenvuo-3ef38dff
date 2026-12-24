import { createContext, useContext, useEffect, useMemo, useState, type ReactNode, createElement } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

async function checkMfaPending(): Promise<boolean> {
  try {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    return !!(data && data.currentLevel === "aal1" && data.nextLevel === "aal2");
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
    return () => {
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
