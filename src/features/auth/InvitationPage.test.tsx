import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const edge = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('./AuthContext', () => ({ useAuth: () => ({ refresh: vi.fn() }) }));
vi.mock('./supabaseClient', () => ({
  appUrl: 'https://aurora.example',
  privateSpaceId: '00000000-0000-4000-8000-000000000001',
  supabase: { functions: { invoke: edge.invoke }, auth: {} },
}));
import { InvitationPage } from './AuthPages';

const token = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFG';
function renderInvitation() { return render(<MemoryRouter initialEntries={['/invite']}><InvitationPage /></MemoryRouter>); }

describe('invitation redemption page', () => {
  beforeEach(() => {
    edge.invoke.mockReset();
    window.sessionStorage.clear();
    window.history.replaceState({ routerState: true }, '', '/invite');
  });

  it('cleans the fragment before redemption and sends only the expected token and email to the redemption endpoint', async () => {
    window.history.replaceState(window.history.state, '', `/invite#token=${token}`);
    edge.invoke.mockResolvedValue({ data: { accepted: true }, error: null });
    renderInvitation();
    await screen.findByLabelText('Invited email address');
    expect(window.location.hash).toBe('');
    expect(window.location.href).not.toContain(token);
    fireEvent.change(screen.getByLabelText('Invited email address'), { target: { value: 'Person@Example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }));
    await waitFor(() => expect(edge.invoke).toHaveBeenCalledWith('redeem-invitation', { body: { token, email: 'Person@Example.test' } }));
    expect(await screen.findByText(/secure account confirmation link/i)).toBeInTheDocument();
    expect(window.sessionStorage.getItem('aurora.invitation.token.v1')).toBeNull();
  });

  it('shows a generic failure without exposing the token when server redemption is rejected', async () => {
    window.history.replaceState(window.history.state, '', `/invite#token=${token}`);
    edge.invoke.mockResolvedValue({ data: { error: 'invalid_invitation' }, error: null });
    renderInvitation();
    await screen.findByLabelText('Invited email address');
    fireEvent.change(screen.getByLabelText('Invited email address'), { target: { value: 'person@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Accept invitation' }));
    expect(await screen.findByText(/may be invalid, expired, revoked, or already used/i)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain(token);
  });
});
