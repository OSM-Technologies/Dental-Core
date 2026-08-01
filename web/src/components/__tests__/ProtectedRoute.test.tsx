import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PermissionRoute, ProtectedRoute } from '../ProtectedRoute';

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders children when access token exists', () => {
    localStorage.setItem('accessToken', 'valid-token');

    const { getByText } = render(
      <MemoryRouter>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(getByText('Protected Content')).toBeDefined();
  });

  it('redirects to /login when no access token', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <ProtectedRoute>
          <div>Protected Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(container.innerHTML).not.toContain('Protected Content');
  });

  it('redirects to /login when token is empty string', () => {
    localStorage.setItem('accessToken', '');

    const { container } = render(
      <MemoryRouter initialEntries={['/settings']}>
        <ProtectedRoute>
          <div>Settings Content</div>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(container.innerHTML).not.toContain('Settings Content');
  });

  it('restores the session with refresh token before rendering children', async () => {
    localStorage.setItem('refreshToken', 'valid-refresh');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            refresh: {
              accessToken: 'new-access',
              refreshToken: 'new-refresh',
              user: {
                id: 'user-1',
                email: 'dentist@dentalcore.com',
                firstName: 'Carlos',
                lastName: 'Orozco',
                roles: ['DENTIST'],
                permissions: ['patient.read'],
              },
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
    expect(localStorage.getItem('accessToken')).toBe('new-access');
  });

  it('clears invalid refresh token and redirects', async () => {
    localStorage.setItem('refreshToken', 'invalid-refresh');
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
      expect(localStorage.getItem('refreshToken')).toBeNull();
    });
    expect(container.innerHTML).not.toContain('Protected Content');
  });

  it('renders permission route content when permission is present', () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ permissions: ['patient.read'] }),
    );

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
    localStorage.setItem(
      'user',
      JSON.stringify({ permissions: ['appointment.read'] }),
    );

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
