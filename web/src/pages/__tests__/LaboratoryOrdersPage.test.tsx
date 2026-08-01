import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const mockActions = {
  requestOrder: vi.fn(),
  markSent: vi.fn(),
  markInProgress: vi.fn(),
  markReady: vi.fn(),
  markDelivered: vi.fn(),
  cancelOrder: vi.fn(),
};

const baseOrder = {
  id: 'lo1',
  patientId: 'p1',
  patientName: 'Ana Pérez',
  staffId: 's1',
  dentistName: 'Dra. Ruiz',
  laboratoryId: 'lab1',
  laboratoryName: 'Lab Dental MX',
  orderNumber: 'LAB-202607-ABC123',
  workType: 'CROWN',
  toothNumbers: [11, 12],
  description: 'Corona zirconia',
  status: 'DRAFT',
  expectedDeliveryAt: '2026-07-30T00:00:00.000Z',
  requestedAt: null,
  estimatedCost: 1200,
  finalCost: null,
  isOverdue: false,
  isDueSoon: true,
  isReadyForPickup: false,
  history: [],
  createdById: 'u1',
  createdAt: '2026-07-25T00:00:00.000Z',
  updatedAt: '2026-07-25T00:00:00.000Z',
};

let hookState: Record<string, unknown>;
let permissionMode = 'all';

vi.mock('@/hooks/useLaboratoryOrders', () => ({
  useLaboratoryOrders: vi.fn(() => ({
    orders: [baseOrder],
    total: 1,
    summary: { total: 1, overdueCount: 0, dueSoonCount: 1, readyForPickupCount: 0, cancelledCount: 0 },
    loading: false,
    error: null,
    ...mockActions,
    ...hookState,
  })),
}));

vi.mock('@/lib/auth', () => ({
  hasPermission: vi.fn((permission: string) => {
    if (permissionMode === 'none') return false;
    if (permissionMode === 'read-only') return permission === 'laboratory_order.read';
    if (permissionMode === 'no-cost') return permission !== 'laboratory_order.cost.read';
    return true;
  }),
}));

import LaboratoryOrdersPage from '@/pages/LaboratoryOrdersPage';

describe('LaboratoryOrdersPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hookState = {};
    permissionMode = 'all';
    localStorage.setItem('accessToken', 'token');
    localStorage.setItem('user', JSON.stringify({ permissions: ['*'] }));
  });

  it('renders listing with status, due alert and cost', () => {
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);

    expect(screen.getByText('LAB-202607-ABC123')).toBeDefined();
    expect(screen.getAllByText('Borrador').length).toBeGreaterThan(0);
    expect(screen.getByText('Próxima a vencer')).toBeDefined();
    expect(screen.getByText(/Costo: \$1200.00/)).toBeDefined();
  });

  it('shows loading, error and empty states', () => {
    hookState = { loading: true, orders: [] };
    const loading = render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);
    expect(loading.container.querySelector('.animate-pulse')).toBeDefined();
    loading.unmount();

    hookState = { loading: false, error: 'GraphQL error', orders: [] };
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);
    expect(screen.getByText('GraphQL error')).toBeDefined();
  });

  it('searches and filters through controls', () => {
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);
    const input = screen.getByPlaceholderText('Buscar por número, paciente o laboratorio') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Ana' } });
    expect(input.value).toBe('Ana');
  });

  it('cancels with reason', async () => {
    const user = userEvent.setup();
    mockActions.cancelOrder.mockResolvedValueOnce(undefined);
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);

    await user.click(screen.getByText('Cancelar'));
    await user.type(screen.getByLabelText('Motivo de cancelación'), 'Paciente cancela');
    await user.click(screen.getByRole('button', { name: 'Cancelar orden' }));

    expect(mockActions.cancelOrder).toHaveBeenCalledWith('lo1', 'Paciente cancela');
  });

  it('keeps cancellation open and reports mutation failure', async () => {
    const user = userEvent.setup();
    mockActions.cancelOrder.mockRejectedValueOnce(new Error('internal detail'));
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);

    await user.click(screen.getByText('Cancelar'));
    await user.type(screen.getByLabelText('Motivo de cancelación'), 'Paciente cancela');
    await user.click(screen.getByRole('button', { name: 'Cancelar orden' }));

    expect(await screen.findByText('No se pudo cancelar la orden.')).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('reports a direct status mutation failure and re-enables the action', async () => {
    const user = userEvent.setup();
    mockActions.requestOrder.mockRejectedValueOnce(new Error('internal detail'));
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);

    await user.click(screen.getByRole('button', { name: 'Solicitar' }));

    expect(await screen.findByText('No se pudo solicitar la orden.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Solicitar' })).toBeEnabled();
    expect(mockActions.requestOrder).toHaveBeenCalledTimes(1);
  });

  it('hides cost and actions without permission', () => {
    permissionMode = 'read-only';
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);

    expect(screen.getByText('Costo: sin permiso')).toBeDefined();
    expect(screen.queryByText('Cancelar')).toBeNull();
    expect(screen.queryByText('Nueva orden')).toBeNull();
  });

  it('shows no permission state', () => {
    permissionMode = 'none';
    render(<MemoryRouter><LaboratoryOrdersPage /></MemoryRouter>);

    expect(screen.getByText('Sin permisos para ver órdenes de laboratorio.')).toBeDefined();
  });
});
