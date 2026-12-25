const TOKEN_FRAGMENT = /^#token=([A-Za-z0-9_-]{43})$/;
const TOKEN_SESSION_KEY = 'aurora.invitation.token.v1';

export function extractInvitationToken(hash: string): string | null {
  return TOKEN_FRAGMENT.exec(hash)?.[1] ?? null;
}

export function consumeInvitationTokenFromLocation(): string | null {
  const { hash, pathname, search } = window.location;
  const query = new URLSearchParams(search);
  const queryToken = query.get('token');
  if (hash.startsWith('#token') || query.has('token')) {
    query.delete('token');
    const cleanSearch = query.toString();
    window.history.replaceState(window.history.state, '', `${pathname}${cleanSearch ? `?${cleanSearch}` : ''}`);
    try { window.sessionStorage.removeItem(TOKEN_SESSION_KEY); } catch { /* Continue with in-memory redemption if storage is unavailable. */ }
    const token = extractInvitationToken(hash) ?? (queryToken && /^[A-Za-z0-9_-]{43}$/.test(queryToken) ? queryToken : null);
    if (!token) return null;
    try { window.sessionStorage.setItem(TOKEN_SESSION_KEY, token); } catch { /* Current-page redemption still works. */ }
    return token;
  }
  try {
    const token = window.sessionStorage.getItem(TOKEN_SESSION_KEY);
    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
  } catch { return null; }
}

export function clearStoredInvitationToken(): void {
  try { window.sessionStorage.removeItem(TOKEN_SESSION_KEY); } catch { /* The token expires server-side regardless. */ }
}
