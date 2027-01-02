import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { supabase } from "../supabase.js";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

const PROFILE_COLUMNS =
  "id, company_id, full_name, email, phone, username, role, region_id, region_state, status, must_change_password, companies(name)";

export function friendlySignInError(err) {
  const m = String(err?.message || "").toLowerCase();
  if (m.includes("invalid login credentials")) return "Incorrect email or password.";
  if (m.includes("banned")) return "This account has been deactivated. Contact your company administrator.";
  if (m.includes("not confirmed")) return "This account is not activated. Contact your company administrator.";
  if (m.includes("fetch") || m.includes("network")) return "Cannot reach the server. Check your connection and try again.";
  return "Could not sign in. Please try again.";
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: true, session: null, profile: null, error: null });

  const load = useCallback(async (session) => {
    if (!session) {
      setState({ loading: false, session: null, profile: null, error: null });
      return;
    }
    const { data, error } = await supabase
      .from("user_profiles").select(PROFILE_COLUMNS).eq("id", session.user.id).maybeSingle();
    setState({ loading: false, session, profile: data || null, error: error ? error.message : null });
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) load(data.session); });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      // Defer: calling Supabase from inside this callback can deadlock the auth client.
      setTimeout(() => { if (active) load(session); }, 0);
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [load]);

  const signIn = useCallback(async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    return { error: error ? friendlySignInError(error) : null };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setState({ loading: false, session: null, profile: null, error: null });
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await load(data.session);
  }, [load]);

  const value = useMemo(() => ({ ...state, signIn, signOut, refreshProfile }), [state, signIn, signOut, refreshProfile]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
