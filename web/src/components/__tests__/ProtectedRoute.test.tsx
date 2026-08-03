import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PermissionRoute, ProtectedRoute } from '../ProtectedRoute';
import { clearSession, setSession } from '@/lib/auth';

const testUser = {
  id: 'user-1',
  email: 'dentist@dentalcore.com',
  firstName: 'Carlos',
  lastName: 'Orozco',
  roles: ['DENTIST'],
  permissions: ['patient.read'],
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    clearSession();
    vi.restoreAllMocks();
  });

  it('renders children when access token exists in memory', () => {
    setSession({
      accessToken: 'valid-token',
      refreshToken: 'refresh',
      user: testUser,
    });

    const { getByText } = render(
      <MemoryRouter>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(getByText('Protected Content')).toBeDefined();
  });

  it('redirects to /login when no session exists', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(container.innerHTML).not.toContain('Protected Content');
    });
  });

  it('restores the session via cookie refresh before rendering children', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            refresh: {
              accessToken: 'new-access',
              refreshToken: 'new-refresh',
              user: testUser,
            },
          },
        }),
    } as Response);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Protected Content')).toBeDefined();
    expect(localStorage.getItem('accessToken')).toBeNull();
  });

  it('clears invalid session and redirects', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          errors: [{ message: 'Session revoked' }],
        }),
    } as Response);

    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(container.innerHTML).not.toContain('Protected Content');
    });
  });

  it('renders permission route content when permission is present', () => {
    setSession({
      accessToken: 'token',
      refreshToken: 'refresh',
      user: { ...testUser, permissions: ['patient.read'] },
    });

    render(
      <MemoryRouter>
        <PermissionRoute permission="patient.read">
          <div>Patients Content</div>
        </PermissionRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText('Patients Content')).toBeDefined();
  });

  it('shows forbidden when permission is missing', () => {
    setSession({
      accessToken: 'token',
      refreshToken: 'refresh',
      user: { ...testUser, permissions: ['appointment.read'] },
    });

    render(
      <MemoryRouter>
        <PermissionRoute permission="patient.read">
          <div>Patients Content</div>
        </PermissionRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText('Acceso restringido')).toBeDefined();
    expect(screen.queryByText('Patients Content')).toBeNull();
  });
});
