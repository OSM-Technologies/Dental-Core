import { describe, it, expect, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProtectedRoute } from '../ProtectedRoute';

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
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
});
