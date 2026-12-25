import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const auth = vi.hoisted(() => ({ value: { status: 'anonymous' as string, user: null as { email: string } | null, signOut: vi.fn() } }));
vi.mock('./AuthContext', () => ({ useAuth: () => auth.value }));
import { PrivateWorldPage } from './PrivateWorldPage';

function visit(path = '/our-little-world') {
  return render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/our-little-world" element={<PrivateWorldPage />} /><Route path="/sign-in" element={<p>Sign-in boundary</p>} /></Routes></MemoryRouter>);
}

describe('private world authorization boundary', () => {
  beforeEach(() => { auth.value = { status: 'anonymous', user: null, signOut: vi.fn() }; window.localStorage.clear(); });
  it('routes a direct anonymous visit to sign-in', () => { visit(); expect(screen.getByText('Sign-in boundary')).toBeInTheDocument(); });
  it('fails closed while membership is unresolved', () => { auth.value.status = 'loading'; visit(); expect(screen.getByRole('status')).toHaveTextContent('Opening the next portal'); expect(screen.queryByText('Membership verified')).not.toBeInTheDocument(); });
  it('denies non-members and revoked members', () => { auth.value.status = 'non-member'; const first = visit(); expect(screen.getByText('This place is private.')).toBeInTheDocument(); first.unmount(); auth.value.status = 'revoked'; visit(); expect(screen.getByText('This place is private.')).toBeInTheDocument(); });
  it('does not accept discovery or forged browser data as membership', () => { window.localStorage.setItem('aurora.discovery.progress.v1', JSON.stringify({ solved: true })); auth.value.status = 'non-member'; visit(); expect(screen.getByText('This place is private.')).toBeInTheDocument(); });
  it('shows the private shell only for an active member and supports sign-out', () => { auth.value.status = 'member'; auth.value.user = { email: 'member@example.test' }; auth.value.signOut = vi.fn(); visit(); expect(screen.getByText('Membership verified for member@example.test. The private experience will be added in a later phase; no personal content is loaded yet.')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button', { name: 'Sign out' })); expect(auth.value.signOut).toHaveBeenCalledOnce(); });
});
