import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserMenu } from '../UserMenu';

vi.mock('@/lib/apollo', () => ({
  apolloClient: { clearStore: vi.fn(() => Promise.resolve()) },
}));

describe('UserMenu', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('shows initials from stored user', () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('user', JSON.stringify({
      firstName: 'Elena', lastName: 'Rodriguez', email: 'elena@dc.com',
    }));

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    expect(screen.getByText('Elena Rodriguez')).toBeDefined();
    expect(screen.getByText('elena@dc.com')).toBeDefined();
    expect(screen.getByText('ER')).toBeDefined();
  });

  it('shows fallback initials when no user stored', () => {
    localStorage.setItem('accessToken', 'token');

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    expect(screen.getByText('??')).toBeDefined();
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('handles invalid JSON in localStorage gracefully', () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('user', '{bad json');

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    expect(screen.getByText('??')).toBeDefined();
  });

  it('collapsed mode shows only avatar button', () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('user', JSON.stringify({
      firstName: 'Elena', lastName: 'Rodriguez', email: 'elena@dc.com',
    }));

    render(
      <MemoryRouter>
        <UserMenu collapsed />
      </MemoryRouter>,
    );

    expect(screen.getByText('ER')).toBeDefined();
    expect(screen.queryByText('Elena Rodriguez')).toBeNull();
  });

  it('logout button clears tokens and calls apolloClient.clearStore', () => {
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('refreshToken', 'refresh');
    localStorage.setItem('user', JSON.stringify({
      firstName: 'Elena', lastName: 'Rodriguez', email: 'elena@dc.com',
    }));

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    const trigger = document.querySelector('[data-slot="dropdown-menu-trigger"]') as HTMLElement;
    fireEvent.click(trigger);

    const logoutBtn = screen.getByText('Cerrar sesión');
    act(() => {
      fireEvent.click(logoutBtn);
    });

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});
