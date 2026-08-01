import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSession,
  getAccessToken,
  getEffectivePermissions,
  getRefreshToken,
  getStoredUser,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  refreshSession,
  setSession,
} from '../auth';

const user = {
  id: 'user-1',
  email: 'dentist@dentalcore.com',
  firstName: 'Carlos',
  lastName: 'Orozco',
  roles: ['DENTIST'],
  permissions: ['patient.read'],
};

describe('auth session helpers', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('stores and returns the complete session', () => {
    setSession({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user,
    });

    expect(getAccessToken()).toBe('access-token');
    expect(getRefreshToken()).toBe('refresh-token');
    expect(getStoredUser()).toEqual(user);
  });

  it('treats empty tokens as missing', () => {
    localStorage.setItem('accessToken', '');
    localStorage.setItem('refreshToken', '');

    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it('clears access token, refresh token and user', () => {
    setSession({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user,
    });

    clearSession();

    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });

  it('refreshes and updates stored permissions', async () => {
    localStorage.setItem('refreshToken', 'old-refresh');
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

    const session = await refreshSession();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(session.accessToken).toBe('new-access');
    expect(getAccessToken()).toBe('new-access');
    expect(getRefreshToken()).toBe('new-refresh');
    expect(getStoredUser()?.permissions).toEqual([
      'role.read',
      'permission.read',
    ]);
  });

  it('throws and clears storage when refresh fails', async () => {
    localStorage.setItem('accessToken', 'old-access');
    localStorage.setItem('refreshToken', 'old-refresh');
    localStorage.setItem('user', JSON.stringify(user));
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

  it('checks permissions without wildcard bypass', () => {
    setSession({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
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
