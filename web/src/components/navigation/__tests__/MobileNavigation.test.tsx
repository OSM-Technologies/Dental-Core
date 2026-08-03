import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MobileNavigation } from '../MobileNavigation';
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

describe('MobileNavigation', () => {
  beforeEach(() => {
    clearSession();
    setSession({
      accessToken: 'test-token',
      refreshToken: 'test-refresh',
      user: {
        id: 'user-1',
        firstName: 'Admin',
        lastName: 'DentalCore',
        email: 'admin@dentalcore.test',
        roles: ['ADMIN'],
        permissions: allNavPermissions,
      },
    });
  });

  it('returns null content when closed', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={false} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.queryByText('DentalCore')).toBeNull();
  });

  it('renders drawer when open', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    expect(screen.getByText('DentalCore')).toBeDefined();
  });

  it('renders all navigation links when open', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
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

  it('highlights Pacientes on patient record route', () => {
    render(
      <MemoryRouter initialEntries={['/patients/123/records']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    const patientsLink = screen.getByText('Pacientes').closest('a');
    expect(patientsLink?.className).toContain('bg-muted');
    expect(patientsLink?.className).toContain('text-secondary');
  });

  it('closes on Escape key', () => {
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <MobileNavigation open={true} onClose={onClose} />
      </MemoryRouter>,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('highlights active link', () => {
    render(
      <MemoryRouter initialEntries={['/staff']}>
        <MobileNavigation open={true} onClose={vi.fn()} />
      </MemoryRouter>,
    );

    const staffLink = screen.getByText('Personal').closest('a');
    expect(staffLink?.className).toContain('bg-muted');
    expect(staffLink?.className).toContain('text-secondary');
  });
});
