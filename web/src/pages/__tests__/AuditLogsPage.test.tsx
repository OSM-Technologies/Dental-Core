import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import type { AuditLog } from '@/hooks/useAuditLogs';
import { auditActionLabel, auditResourceLabel } from '@/lib/auditLogLabels';

const baseLog: AuditLog = {
  id: 'log-1',
  userId: 'user-1',
  action: 'USER_UPDATED',
  resourceType: 'user',
  resourceId: 'user-2',
  ipAddress: '127.0.0.1',
  userAgent: 'Vitest',
  createdAt: '2026-08-01T08:30:00Z',
  user: {
    id: 'user-1',
    firstName: 'Admin',
    lastName: 'DentalCore',
    email: 'admin@dentalcore.test',
    status: 'ACTIVE',
  },
  metadata: {
    accessToken: '[REDACTED]',
    changes: {
      previousValues: { firstName: 'Admin' },
      newValues: { firstName: 'Administrador', sessionToken: '[REDACTED]' },
    },
  },
};

let hookState: Record<string, unknown>;
let permissionMode = 'allowed';

const useAuditLogsMock = vi.fn();
const useAuditLogByIdMock = vi.fn();

vi.mock('@/hooks/useAuditLogs', () => ({
  useAuditLogs: (...args: unknown[]) => useAuditLogsMock(...args),
  useAuditLogById: (...args: unknown[]) => useAuditLogByIdMock(...args),
}));

vi.mock('@/lib/auth', () => ({
  hasPermission: vi.fn((permission: string) => {
    if (permissionMode === 'none') return false;
    return permission === 'audit_log.read';
  }),
}));

import AuditLogsPage from '@/pages/AuditLogsPage';

describe('AuditLogsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hookState = {};
    permissionMode = 'allowed';
    useAuditLogsMock.mockImplementation(() => ({
      logs: [baseLog],
      total: 1,
      skip: 0,
      take: 20,
      loading: false,
      error: null,
      ...hookState,
    }));
    useAuditLogByIdMock.mockImplementation((id?: string | null) => ({
      log: id ? baseLog : null,
      loading: false,
      error: null,
    }));
  });

  it('renders translated audit log rows and summaries', () => {
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Auditoría/)).toBeDefined();
    expect(screen.getAllByText('Usuario actualizado').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Admin DentalCore/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Cambios: firstName/).length).toBeGreaterThan(0);
  });

  it('translates treatment plan payment audit events', () => {
    expect(auditActionLabel('TREATMENT_PLAN_PAYMENT_CREATED')).toBe(
      'Pago de plan de tratamiento registrado',
    );
    expect(auditResourceLabel('TreatmentPlanPayment')).toBe('Pago de plan');
  });

  it('updates filters and clears them', () => {
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    const search = screen.getAllByPlaceholderText(
      'Buscar actor, acción o recurso',
    )[0] as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'admin' } });

    expect(search.value).toBe('admin');
    expect(useAuditLogsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: 'admin' }),
      0,
      20,
    );

    fireEvent.click(screen.getAllByText('Limpiar')[0]);
    expect(useAuditLogsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: undefined }),
      0,
      20,
    );
  });

  it('rejects an inverted audit date range before querying', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    const fromDate = screen.getAllByLabelText('Desde')[0];
    const toDate = screen.getAllByLabelText('Hasta')[0];
    await user.click(fromDate);
    const fromCell = Array.from(document.querySelectorAll('[role="gridcell"]')).find(
      (cell) => cell.textContent?.trim() === '10' && !cell.closest('[class*="outside"]'),
    );
    expect(fromCell).toBeDefined();
    await user.click(fromCell!.querySelector('button') as HTMLElement);
    await user.click(toDate);
    const toCell = Array.from(document.querySelectorAll('[role="gridcell"]')).find(
      (cell) => cell.textContent?.trim() === '1' && !cell.closest('[class*="outside"]'),
    );
    expect(toCell).toBeDefined();
    await user.click(toCell!.querySelector('button') as HTMLElement);

    expect(screen.getByRole('alert')).toHaveTextContent('La fecha inicial debe ser anterior o igual a la fecha final.');
    expect(useAuditLogsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        fromDate: expect.any(String),
        toDate: undefined,
      }),
      0,
      20,
    );
  });

  it('opens mobile filter sheet', () => {
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Filtros/i }));

    expect(screen.getByText(/Refina el visor de auditoría/)).toBeDefined();
  });

  it('opens detail with before-after values and redacted metadata', async () => {
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getAllByRole('button', { name: /Detalle/i })[0]);

    expect(await screen.findByText(/Detalle de auditoría/)).toBeDefined();
    expect(screen.getByText(/Antes \/ Después/)).toBeDefined();
    expect(screen.getByText('Administrador')).toBeDefined();
    expect(screen.getAllByText('[REDACTED]').length).toBeGreaterThan(0);
    expect(screen.queryByText('plain-token')).toBeNull();
  });

  it('shows loading, error and empty states', () => {
    hookState = { loading: true, logs: [] };
    const loading = render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );
    expect(loading.container.querySelector('.animate-pulse')).toBeDefined();
    loading.unmount();

    hookState = { loading: false, error: 'GraphQL error', logs: [] };
    const errored = render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('GraphQL error')).toBeDefined();
    errored.unmount();

    hookState = { loading: false, error: null, logs: [], total: 0 };
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/No hay registros de auditoría/)).toBeDefined();
  });

  it('shows local no-permission state', () => {
    permissionMode = 'none';
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Sin permisos para ver auditoría/)).toBeDefined();
  });

  it('paginates results', () => {
    hookState = { logs: [baseLog], total: 45 };
    render(
      <MemoryRouter>
        <AuditLogsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('1–20 de 45')).toBeDefined();

    fireEvent.click(screen.getByText('Siguiente'));

    expect(useAuditLogsMock).toHaveBeenLastCalledWith(
      expect.any(Object),
      20,
      20,
    );
  });
});
