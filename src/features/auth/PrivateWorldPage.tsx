import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { LoadingState } from '../../app/LoadingState';

export function PrivateWorldPage() {
  const { status, user, signOut } = useAuth(); const location = useLocation();
  if (status === 'loading') return <LoadingState />;
  if (status === 'unconfigured') return <main className="page-wrap auth-page"><p className="eyebrow">PRIVATE WORLD</p><h1>Not connected yet.</h1><p>Supabase setup is required before this space can be opened. No private content is loaded in this state.</p></main>;
  if (status === 'anonymous') return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />;
  if (status !== 'member') return <main className="page-wrap auth-page"><p className="eyebrow">INVITATION REQUIRED</p><h1>This place is private.</h1><p>Access is available only to invited members. Discovery progress and browser data do not grant access.</p><Link className="button button--outline" to="/sign-in">Sign in</Link></main>;
  return <PrivateShell userEmail={user?.email ?? ''} signOut={signOut} />;
}
function PrivateShell({ userEmail, signOut }: { userEmail: string; signOut: () => Promise<void> }) {
  return <main className="page-wrap auth-page private-shell"><p className="eyebrow">A PRIVATE PLACE</p><h1>Our Little<br/><em>World</em></h1><p>Membership verified for {userEmail}. The private experience will be added in a later phase; no personal content is loaded yet.</p><button className="button button--outline" onClick={() => void signOut()}>Sign out</button><Link className="quiet-link" to="/">Back to Aurora Arcade</Link></main>;
}
