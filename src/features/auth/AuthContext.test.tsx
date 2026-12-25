import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

type MockSession = { user: { id: string; email: string } };
type LookupResult = { data: { status: string } | null; error: Error | null };
const fake = vi.hoisted(() => ({
  session: null as MockSession | null,
  listener: null as ((event: string, session: MockSession | null) => void) | null,
  membershipCalls: [] as Array<{ userId: string; resolve: (result: LookupResult) => void; reject: (reason?: unknown) => void }>,
  signOut: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock('./supabaseClient', () => ({
  supabaseConfigured: true,
  privateSpaceId: '00000000-0000-4000-8000-000000000001',
  supabase: {
    auth: {
      getSession: fake.getSession,
      onAuthStateChange: (callback: (event: string, session: MockSession | null) => void) => {
        fake.listener = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      signOut: fake.signOut,
    },
    from: () => {
      let userId = '';
      const query = {
        select: () => query,
        eq: (field: string, value: string) => { if (field === 'user_id') userId = value; return query; },
        maybeSingle: () => new Promise<LookupResult>((resolve, reject) => fake.membershipCalls.push({ userId, resolve, reject })),
      };
      return query;
    },
  },
}));

function session(id: string): MockSession { return { user: { id, email: `${id}@example.test` } }; }
function Probe() {
  const auth = useAuth();
  return <div><span>{auth.status}</span><span>{auth.user?.email}</span><button onClick={() => void auth.refresh()}>Refresh auth</button><button onClick={() => void auth.signOut()}>Sign out</button></div>;
}
function resolveLookup(index: number, status: string | null) {
  act(() => fake.membershipCalls[index].resolve({ data: status ? { status } : null, error: null }));
}

describe('auth session and membership restoration', () => {
  beforeEach(() => {
    fake.session = session('member'); fake.listener = null; fake.membershipCalls = [];
    fake.signOut.mockReset().mockResolvedValue({ error: null });
    fake.getSession.mockReset().mockImplementation(async () => ({ data: { session: fake.session }, error: null }));
  });

  it('restores a persisted session and authorizes a current active member', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(1));
    expect(fake.membershipCalls[0].userId).toBe('member');
    resolveLookup(0, 'active');
    await waitFor(() => expect(screen.getByText('member')).toBeInTheDocument());
    expect(screen.getByText('member@example.test')).toBeInTheDocument();
  });

  it('cannot restore membership after sign-out while a lookup is pending', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(screen.getByText('anonymous')).toBeInTheDocument();
    resolveLookup(0, 'active');
    await waitFor(() => expect(screen.getByText('anonymous')).toBeInTheDocument());
    expect(screen.queryByText('member@example.test')).not.toBeInTheDocument();
  });

  it('suspends the prior member before checking a newly signed-in non-member', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(1));
    resolveLookup(0, 'active');
    await waitFor(() => expect(screen.getByText('member')).toBeInTheDocument());

    fake.session = session('visitor');
    act(() => fake.listener?.('SIGNED_IN', fake.session));
    expect(screen.getByText('loading')).toBeInTheDocument();
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(2));
    expect(fake.membershipCalls[1].userId).toBe('visitor');
    resolveLookup(1, null);
    await waitFor(() => expect(screen.getByText('non-member')).toBeInTheDocument());
    expect(screen.queryByText('member@example.test')).not.toBeInTheDocument();
  });

  it('ignores an older overlapping membership response that completes out of order', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh auth' }));
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(2));
    resolveLookup(1, 'active');
    await waitFor(() => expect(screen.getByText('member')).toBeInTheDocument());
    resolveLookup(0, null);
    await waitFor(() => expect(screen.getByText('member')).toBeInTheDocument());
  });

  it('ignores an older failed lookup after a newer request succeeds', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh auth' }));
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(2));
    resolveLookup(1, 'active');
    await waitFor(() => expect(screen.getByText('member')).toBeInTheDocument());
    await act(async () => { fake.membershipCalls[0].reject(new Error('stale lookup failed')); });
    expect(screen.getByText('member')).toBeInTheDocument();
  });

  it('keeps revoked membership denied', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(fake.membershipCalls).toHaveLength(1));
    resolveLookup(0, 'revoked');
    await waitFor(() => expect(screen.getByText('revoked')).toBeInTheDocument());
  });
});
