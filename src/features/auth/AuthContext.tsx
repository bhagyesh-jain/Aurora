import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { privateSpaceId, supabase, supabaseConfigured, type MembershipState } from './supabaseClient';

type AuthValue = { user: User | null; session: Session | null; status: MembershipState; refresh: () => Promise<void>; signOut: () => Promise<void> };
const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<MembershipState>(supabaseConfigured ? 'loading' : 'unconfigured');
  const requestGeneration = useRef(0);
  const currentUserId = useRef<string | null>(null);
  const refresh = useCallback(async () => {
    const request = ++requestGeneration.current;
    if (!supabase) { currentUserId.current = null; setSession(null); setStatus('unconfigured'); return; }
    setStatus('loading');
    try {
      const { data: { session: current }, error } = await supabase.auth.getSession();
      if (request !== requestGeneration.current) return;
      if (error || !current) { currentUserId.current = null; setSession(null); setStatus('anonymous'); return; }
      const userId = current.user.id;
      currentUserId.current = userId;
      setSession(current);
      const { data, error: membershipError } = await supabase.from('private_space_memberships').select('status').eq('space_id', privateSpaceId).eq('user_id', userId).maybeSingle();
      if (request !== requestGeneration.current || currentUserId.current !== userId) return;
      if (membershipError) { setStatus('non-member'); return; }
      if (data?.status === 'active') setStatus('member');
      else if (data?.status === 'revoked') setStatus('revoked');
      else setStatus('non-member');
    } catch {
      if (request === requestGeneration.current) setStatus('non-member');
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      const request = ++requestGeneration.current;
      currentUserId.current = next?.user.id ?? null;
      setSession(next);
      setStatus(next ? 'loading' : 'anonymous');
      if (next) queueMicrotask(() => { if (alive && request === requestGeneration.current) void refresh(); });
    });
    void refresh();
    const revalidate = () => { if (document.visibilityState === 'visible') void refresh(); };
    window.addEventListener('focus', revalidate);
    document.addEventListener('visibilitychange', revalidate);
    return () => { alive = false; requestGeneration.current += 1; subscription.unsubscribe(); window.removeEventListener('focus', revalidate); document.removeEventListener('visibilitychange', revalidate); };
  }, [refresh]);

  const signOut = useCallback(async () => {
    requestGeneration.current += 1;
    currentUserId.current = null;
    setSession(null);
    setStatus(supabaseConfigured ? 'anonymous' : 'unconfigured');
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) await supabase.auth.signOut({ scope: 'local' });
    } catch {
      try { await supabase.auth.signOut({ scope: 'local' }); } catch { /* Local application state stays cleared. */ }
    }
  }, []);
  const value = useMemo(() => ({ user: session?.user ?? null, session, status, refresh, signOut }), [session, status, refresh, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used within AuthProvider'); return value; }
