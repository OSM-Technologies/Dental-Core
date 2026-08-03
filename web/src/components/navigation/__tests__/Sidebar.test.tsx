import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Sidebar } from '../Sidebar';
import { clearSession, setSession } from '@/lib/auth';

vi.mock('@/lib/apollo', () => ({
  apolloClient: { clearStore: vi.fn(() => Promise.resolve()) },
}));

const allNavPermissions = [
  'dashboard.read',
  'patient.read',
  'appointment.read',
  'staff.read',
  'treatment.read',
  'inventory.read',
  'laboratory_order.read',
  'role.read',
  'permission.read',
  'user.read',
  'audit_log.read',
  'clinic_settings.read',
];

const testUser = {
  firstName: 'Admin',
  lastName: 'DentalCore',
  email: 'admin@dentalcore.test',
  roles: ['ADMIN'],
  permissions: allNavPermissions,
};

describe('Sidebar', () => {
  beforeEach(() => {
    clearSession();
    setSession({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      user: {
        id: 'user-1',
        ...testUser,
      },
    });
  });

  it('renders all navigation links', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Dashboard')).toBeDefined();
    expect(screen.getByText('Pacientes')).toBeDefined();
    expect(screen.getByText('Citas')).toBeDefined();
    expect(screen.getByText('Personal')).toBeDefined();
    expect(screen.getByText('Tratamientos')).toBeDefined();
    expect(screen.getByText('Inventario')).toBeDefined();
    expect(screen.getByText('Laboratorio')).toBeDefined();
    expect(screen.getByText('Accesos')).toBeDefined();
    expect(screen.getByText('Auditoria')).toBeDefined();
    expect(screen.getByText('Configuración')).toBeDefined();
  });

  it('highlights Pacientes on all patient child routes', () => {
    render(
      <MemoryRouter initialEntries={['/patients/123/records']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const patientsLink = screen.getByText('Pacientes').closest('a');
    expect(patientsLink?.className).toContain('bg-muted');
    expect(patientsLink?.className).toContain('text-secondary');
  });

  it('hides labels in collapsed mode', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={true} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const navLinks = document.querySelectorAll('nav a span');
    const visibleLabels = Array.from(navLinks).filter((s) => !s.className.includes('absolute'));
    expect(visibleLabels).toHaveLength(0);
  });

  it('collapsed mode shows aria-labels on links', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={true} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const links = document.querySelectorAll('a[aria-label]');
    expect(links.length).toBeGreaterThan(0);
  });

  it('collapsed nav is narrower', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={true} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-16');
  });

  it('expanded nav is wider', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const aside = document.querySelector('aside');
    expect(aside?.className).toContain('w-56');
  });

  it('highlight active link for current route', () => {
    render(
      <MemoryRouter initialEntries={['/patients']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const patientsLink = screen.getByText('Pacientes').closest('a');
    expect(patientsLink?.className).toContain('bg-muted');
    expect(patientsLink?.className).toContain('text-secondary');
  });

  it('only one element has aria-current="page"', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const currentPages = document.querySelectorAll('[aria-current="page"]');
    expect(currentPages.length).toBe(1);
    expect(currentPages[0].textContent).toContain('Dashboard');
  });

  it('access and audit are never simultaneously active', () => {
    render(
      <MemoryRouter initialEntries={['/access/audit-logs']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const currentPages = document.querySelectorAll('[aria-current="page"]');
    expect(currentPages.length).toBe(1);
    expect(currentPages[0].textContent).toContain('Auditoria');

    const accesosLink = screen.getByText('Accesos').closest('a');
    expect(accesosLink?.className.split(/\s+/)).not.toContain('bg-muted');

    const auditoriaLink = screen.getByText('Auditoria').closest('a');
    expect(auditoriaLink?.className.split(/\s+/)).toContain('bg-muted');
  });

  it('only access is active on /access', () => {
    render(
      <MemoryRouter initialEntries={['/access']}>
        <Sidebar collapsed={false} onToggle={vi.fn()} />
      </MemoryRouter>,
    );

    const currentPages = document.querySelectorAll('[aria-current="page"]');
    expect(currentPages.length).toBe(1);
    expect(currentPages[0].textContent).toContain('Accesos');

    const auditoriaLink = screen.getByText('Auditoria').closest('a');
    expect(auditoriaLink?.className.split(/\s+/)).not.toContain('bg-muted');
  });

  it('calls onToggle when collapse button clicked', () => {
    const onToggle = vi.fn();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Sidebar collapsed={false} onToggle={onToggle} />
      </MemoryRouter>,
    );

    const buttons = document.querySelectorAll('aside button');
    const toggleBtn = Array.from(buttons).find((b) =>
      b.getAttribute('aria-label') === 'Collapse sidebar',
    ) as HTMLElement;
    fireEvent.click(toggleBtn!);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
