import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserMenu } from '../UserMenu';

const mocks = vi.hoisted(() => ({
  clearStore: vi.fn(() => Promise.resolve()),
  mutate: vi.fn(() => Promise.resolve()),
  navigate: vi.fn(),
}));

vi.mock('@/lib/apollo', () => ({
  apolloClient: { clearStore: mocks.clearStore, mutate: mocks.mutate },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>(
    'react-router-dom',
  );
  return {
    ...actual,
    useNavigate: () => mocks.navigate,
  };
});

describe('UserMenu', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.clearStore.mockResolvedValue(undefined);
    mocks.mutate.mockResolvedValue(undefined);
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

  it('logout button calls backend and then clears local session', async () => {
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
    fireEvent.click(logoutBtn);

    await waitFor(() => {
      expect(mocks.mutate).toHaveBeenCalledTimes(1);
    });

    expect(localStorage.getItem('accessToken')).toBeNull();
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(mocks.clearStore).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledWith('/login', { replace: true });
  });

  it('clears local session even when backend logout fails', async () => {
    mocks.mutate.mockRejectedValueOnce(new Error('Unauthorized'));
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
    fireEvent.click(screen.getByText('Cerrar sesión'));

    await waitFor(() => {
      expect(localStorage.getItem('accessToken')).toBeNull();
    });
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(mocks.clearStore).toHaveBeenCalledTimes(1);
  });
});
