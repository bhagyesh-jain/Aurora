import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { appUrl, privateSpaceId, supabase } from './supabaseClient';
import { clearStoredInvitationToken, consumeInvitationTokenFromLocation } from './invitationToken';

function AuthFrame({ children }: { children: React.ReactNode }) { return <main className="page-wrap auth-page"><span className="preview-moon" aria-hidden="true">☾</span>{children}<Link className="quiet-link" to="/our-little-world-preview">Return to the preview</Link></main>; }
export function SignInPage() {
  const [email, setEmail] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); if (!supabase) return; setBusy(true); setMessage(''); const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: `${appUrl}/auth/callback` } }); setBusy(false); setMessage(error ? 'Sign-in could not be started. Check the address or use your invitation link.' : 'If this address is already invited, a secure sign-in link is on its way.'); }
  return <AuthFrame><p className="eyebrow">MEMBERS ONLY</p><h1>Step inside<br/><em>Our Little World</em></h1>{!supabase ? <p role="status">Authentication is not configured yet. Add the Supabase browser settings from the setup guide.</p> : <form className="auth-form" onSubmit={submit}><label htmlFor="signin-email">Email address</label><input id="signin-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /><button className="button button--primary" disabled={busy}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button><p role="status" aria-live="polite">{message}</p><p className="auth-note">Accounts are invitation-only. This form cannot create a new account.</p></form>}</AuthFrame>;
}

export function InvitationPage() {
  const [token, setToken] = useState<string | null>(null); const [tokenChecked, setTokenChecked] = useState(false); const tokenRead = useRef(false); const [email, setEmail] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (tokenRead.current) return; tokenRead.current = true; setToken(consumeInvitationTokenFromLocation()); setTokenChecked(true); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!supabase || !token) return;
    setBusy(true); setMessage('');
    try {
      const { data, error } = await supabase.functions.invoke('redeem-invitation', { body: { token, email: email.trim() } });
      if (data?.accepted === true) clearStoredInvitationToken();
      setMessage(error || data?.error ? 'This invitation could not be accepted. It may be invalid, expired, revoked, or already used.' : 'Check your email for the secure account confirmation link.');
    } catch {
      setMessage('This invitation could not be accepted. Please check your connection or ask the inviter for help.');
    } finally { setBusy(false); }
  }
  return <AuthFrame><p className="eyebrow">A PERSONAL INVITATION</p><h1>Your world<br/><em>is waiting.</em></h1>{!tokenChecked ? <p role="status">Checking invitation link…</p> : !token ? <p role="alert">This invitation link is incomplete or malformed. Ask the inviter for a fresh link.</p> : !supabase ? <p role="status">Invitations are not configured yet. Please try again after setup.</p> : <form className="auth-form" onSubmit={submit}><label htmlFor="invite-email">Invited email address</label><input id="invite-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /><p className="auth-note">Use the address the invitation was sent to.</p><button className="button button--primary" disabled={busy}>{busy ? 'Checking invitation…' : 'Accept invitation'}</button><p role="status" aria-live="polite">{message}</p></form>}</AuthFrame>;
}

export function AuthCallbackPage() {
  const { refresh } = useAuth(); const navigate = useNavigate(); const [message, setMessage] = useState('Confirming your invitation…');
  useEffect(() => { let active = true; void (async () => { if (!supabase) { setMessage('Authentication is not configured.'); return; } const { data: { session } } = await supabase.auth.getSession(); if (!session) { setMessage('The confirmation link is invalid or has expired.'); return; } const { error } = await supabase.functions.invoke('complete-invitation', { body: { spaceId: privateSpaceId } }); if (error) { setMessage('We could not confirm this invitation. Please contact the inviter.'); return; } await refresh(); if (active) navigate('/our-little-world', { replace: true }); })(); return () => { active = false; }; }, [navigate, refresh]);
  return <AuthFrame><p className="eyebrow">SECURE ENTRY</p><h1>One moment…</h1><p role="status">{message}</p></AuthFrame>;
}
