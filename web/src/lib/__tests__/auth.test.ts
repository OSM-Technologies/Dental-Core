import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  getAccessToken,
  getEffectivePermissions,
  getRefreshToken,
  getStoredUser,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  onSessionEvent,
  refreshSession,
  setSession,
  type SessionEvent,
} from '../auth';

const user = {
  id: 'user-1',
  email: 'dentist@dentalcore.com',
  firstName: 'Carlos',
  lastName: 'Orozco',
  roles: ['DENTIST'],
  permissions: ['patient.read'],
};

const session = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  user,
};

const originalBroadcastChannel =
  typeof BroadcastChannel !== 'undefined' ? BroadcastChannel : undefined;

function mockBroadcastChannel() {
  const listeners: ((event: MessageEvent) => void)[] = [];
  const MockChannel = vi.fn(function (this: {
    onmessage: ((event: MessageEvent) => void) | null;
    postMessage: (data: unknown) => void;
    close: () => void;
  }) {
    let handler: ((event: MessageEvent) => void) | null = null;
    Object.defineProperty(this, 'onmessage', {
      get: () => handler,
      set: (value: ((event: MessageEvent) => void) | null) => {
        handler = value;
        if (value) {
          listeners.push(value);
        }
      },
    });
    this.postMessage = (data: unknown) => {
      listeners.forEach((listener) =>
        listener({ data } as MessageEvent),
      );
    };
    this.close = () => undefined;
  });
  vi.stubGlobal('BroadcastChannel', MockChannel);
  return MockChannel;
}

describe('auth session helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    if (originalBroadcastChannel) {
      vi.stubGlobal('BroadcastChannel', originalBroadcastChannel);
    }
    delete (window as unknown as Record<string, unknown>).__INITIAL_SESSION__;
    clearSession();
  });

  afterEach(() => {
    clearSession();
  });

  it('stores and returns the complete session in memory', () => {
    setSession(session);

    expect(getAccessToken()).toBe('access-token');
    expect(getRefreshToken()).toBe('refresh-token');
    expect(getStoredUser()).toEqual(user);
  });

  it('does not write tokens to localStorage', () => {
    setSession(session);

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });

  it('clears access token, refresh token and user', () => {
    setSession(session);

    clearSession();

    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('boots from __INITIAL_SESSION__ window hook', () => {
    (window as unknown as Record<string, unknown>).__INITIAL_SESSION__ = session;

    expect(getAccessToken()).toBe('access-token');
    expect(getStoredUser()).toEqual(user);
  });

  it('refreshes via cookie-backed fetch and updates permissions', async () => {
    setSession({ ...session, accessToken: 'old-access' });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            refresh: {
              accessToken: 'new-access',
              refreshToken: 'new-refresh',
              user: {
                ...user,
                roles: ['ADMIN'],
                permissions: ['role.read', 'permission.read'],
              },
            },
          },
        }),
    } as Response);

    const refreshed = await refreshSession();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toEqual(
      expect.objectContaining({ credentials: 'include' }),
    );
    expect(refreshed.accessToken).toBe('new-access');
    expect(getAccessToken()).toBe('new-access');
    expect(getRefreshToken()).toBe('new-refresh');
    expect(getStoredUser()?.permissions).toEqual([
      'role.read',
      'permission.read',
    ]);
  });

  it('throws and clears session when refresh fails', async () => {
    setSession(session);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          errors: [{ message: 'Session revoked' }],
        }),
    } as Response);

    await expect(refreshSession()).rejects.toThrow('Session revoked');
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('broadcasts logged-out on clearSession to other tabs', () => {
    void mockBroadcastChannel();
    const received: SessionEvent[] = [];
    const unsubscribe = onSessionEvent((event) => received.push(event));

    setSession(session);
    clearSession();

    expect(received).toContain('logged-out');
    unsubscribe();
  });

  it('broadcasts logged-in on setSession to other tabs', () => {
    void mockBroadcastChannel();
    const received: SessionEvent[] = [];
    const unsubscribe = onSessionEvent((event) => received.push(event));

    setSession(session);

    expect(received).toContain('logged-in');
    unsubscribe();
  });

  it('checks permissions without wildcard bypass', () => {
    setSession({
      ...session,
      user: {
        ...user,
        permissions: ['patient.read', '*'],
      },
    });

    expect(hasPermission('patient.read')).toBe(true);
    expect(hasPermission('clinical_record.read')).toBe(false);
    expect(hasAnyPermission(['clinical_record.read', 'patient.read'])).toBe(
      true,
    );
    expect(hasAllPermissions(['patient.read', 'appointment.read'])).toBe(false);
    expect(getEffectivePermissions()).toEqual(['patient.read', '*']);
  });
});
