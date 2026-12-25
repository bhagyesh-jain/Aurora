import { beforeEach, describe, expect, it } from 'vitest';
import { clearStoredInvitationToken, consumeInvitationTokenFromLocation, extractInvitationToken } from './invitationToken';

const token = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFG';

describe('invitation token fragment handling', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.history.replaceState({ preserved: true }, '', '/invite');
  });
  it('extracts only the generated base64url token format', () => {
    expect(extractInvitationToken(`#token=${token}`)).toBe(token);
    expect(extractInvitationToken('#token=bad')).toBeNull();
    expect(extractInvitationToken(`#token=${token}&extra=1`)).toBeNull();
  });
  it('removes the fragment while preserving router history state and allows refresh recovery', () => {
    window.history.replaceState({ preserved: true }, '', `/invite?from=email#token=${token}`);
    expect(consumeInvitationTokenFromLocation()).toBe(token);
    expect(window.location.href).not.toContain(token);
    expect(window.location.pathname + window.location.search).toBe('/invite?from=email');
    expect(window.history.state).toEqual({ preserved: true });
    expect(consumeInvitationTokenFromLocation()).toBe(token);
  });
  it('cleans a previously issued query-string link while preserving the existing invitation', () => {
    window.history.replaceState(window.history.state, '', `/invite?from=email&token=${token}`);
    expect(consumeInvitationTokenFromLocation()).toBe(token);
    expect(window.location.search).toBe('?from=email');
    expect(window.location.href).not.toContain(token);
  });
  it('clears malformed token fragments and does not reuse a prior token', () => {
    window.sessionStorage.setItem('aurora.invitation.token.v1', token);
    window.history.replaceState(window.history.state, '', '/invite#token=malformed');
    expect(consumeInvitationTokenFromLocation()).toBeNull();
    expect(window.location.hash).toBe('');
    expect(window.sessionStorage.getItem('aurora.invitation.token.v1')).toBeNull();
  });
  it('clears the per-tab token after successful redemption', () => {
    window.history.replaceState(window.history.state, '', `/invite#token=${token}`);
    expect(consumeInvitationTokenFromLocation()).toBe(token);
    clearStoredInvitationToken();
    expect(consumeInvitationTokenFromLocation()).toBeNull();
  });
});
