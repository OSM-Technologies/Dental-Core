import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserMenu } from '../UserMenu';
import { clearSession, getStoredUser, setSession } from '@/lib/auth';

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

const elena = {
  id: 'user-1',
  firstName: 'Elena',
  lastName: 'Rodriguez',
  email: 'elena@dc.com',
  roles: ['DENTIST'],
  permissions: ['patient.read'],
};

function seedSession(overrides: Partial<typeof elena> = {}) {
  setSession({
    accessToken: 'token',
    user: { ...elena, ...overrides },
  });
}

describe('UserMenu', () => {
  beforeEach(() => {
    clearSession();
    vi.clearAllMocks();
    mocks.clearStore.mockResolvedValue(undefined);
    mocks.mutate.mockResolvedValue(undefined);
  });

  it('shows initials from stored user', () => {
    seedSession();

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    expect(screen.getByText('Elena Rodriguez')).toBeDefined();
    expect(screen.getByText('elena@dc.com')).toBeDefined();
    expect(screen.getByText('ER')).toBeDefined();

    fireEvent.click(
      document.querySelector(
        '[data-slot="dropdown-menu-trigger"]',
      ) as HTMLElement,
    );
    expect(screen.getByText('Odontólogo')).toBeDefined();
  });

  it('shows fallback initials when no user stored', () => {
    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    expect(screen.getByText('??')).toBeDefined();
    expect(screen.getByText('Cargando...')).toBeDefined();
  });

  it('collapsed mode shows only avatar button', () => {
    seedSession();

    render(
      <MemoryRouter>
        <UserMenu collapsed />
      </MemoryRouter>,
    );

    expect(screen.getByText('ER')).toBeDefined();
    expect(screen.queryByText('Elena Rodriguez')).toBeNull();
  });

  it('logout button calls backend and then clears local session', async () => {
    seedSession();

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

    expect(getStoredUser()).toBeNull();
    expect(mocks.clearStore).toHaveBeenCalledTimes(1);
    expect(mocks.navigate).toHaveBeenCalledWith('/login', { replace: true });
  });

  it('clears local session even when backend logout fails', async () => {
    mocks.mutate.mockRejectedValueOnce(new Error('Unauthorized'));
    seedSession();

    render(
      <MemoryRouter>
        <UserMenu />
      </MemoryRouter>,
    );

    const trigger = document.querySelector('[data-slot="dropdown-menu-trigger"]') as HTMLElement;
    fireEvent.click(trigger);
    fireEvent.click(screen.getByText('Cerrar sesión'));

    await waitFor(() => {
      expect(getStoredUser()).toBeNull();
    });
    expect(mocks.clearStore).toHaveBeenCalledTimes(1);
  });
});
