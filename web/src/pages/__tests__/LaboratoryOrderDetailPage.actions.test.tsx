import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const refetch = vi.fn();
const actions = {
  requestOrder: vi.fn(),
  markSent: vi.fn(),
  markInProgress: vi.fn(),
  markReady: vi.fn(),
  markDelivered: vi.fn(),
  cancelOrder: vi.fn(),
};

const order = {
  id: 'order-1',
  patientId: 'patient-1',
  patientName: 'Ana López',
  staffId: 'staff-1',
  dentistName: 'Dra. Ruiz',
  laboratoryId: 'lab-1',
  laboratoryName: 'Laboratorio Central',
  treatmentId: null,
  treatmentName: null,
  treatmentPlanId: null,
  treatmentPlanItemId: null,
  appointmentId: null,
  orderNumber: 'LAB-001',
  workType: 'Corona',
  toothNumbers: [16],
  description: 'Corona de zirconia',
  material: 'Zirconia',
  shade: 'A2',
  status: 'REQUESTED',
  requestedAt: '2026-07-28T10:00:00.000Z',
  sentAt: null,
  expectedDeliveryAt: '2026-08-05T10:00:00.000Z',
  readyAt: null,
  receivedAt: null,
  deliveredAt: null,
  cancelledAt: null,
  cancellationReason: null,
  estimatedCost: 1200,
  finalCost: null,
  clinicalNotes: null,
  internalNotes: null,
  createdById: 'user-1',
  updatedById: null,
  archivedAt: null,
  createdAt: '2026-07-28T10:00:00.000Z',
  updatedAt: '2026-07-28T10:00:00.000Z',
  isOverdue: false,
  isDueSoon: false,
  isReadyForPickup: false,
  history: [],
};

vi.mock('@/hooks/useLaboratoryOrders', () => ({
  useLaboratoryOrder: () => ({
    order,
    loading: false,
    error: null,
    refetch,
  }),
  useLaboratoryOrders: () => actions,
}));

import LaboratoryOrderDetailPage from '@/pages/LaboratoryOrderDetailPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/lab/order-1']}>
      <Routes>
        <Route path="/lab/:orderId" element={<LaboratoryOrderDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LaboratoryOrderDetailPage actions', () => {
  beforeEach(() => {
    clearTestSession();
    vi.clearAllMocks();
    order.status = 'REQUESTED';
    seedTestSession({
      permissions: [
        'laboratory_order.read',
        'laboratory_order.request',
        'laboratory_order.send',
        'laboratory_order.cancel',
      ],
    });
  });

  it('keeps cancellation open when the mutation fails', async () => {
    const user = userEvent.setup();
    actions.cancelOrder.mockRejectedValueOnce(new Error('internal details'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.type(screen.getByLabelText('Motivo de cancelación'), 'Error de captura');
    await user.click(screen.getByRole('button', { name: 'Cancelar orden' }));

    expect(await screen.findByText('No se pudo cancelar la orden.')).toBeDefined();
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(refetch).not.toHaveBeenCalled();
  });

  it('refetches and closes after sending succeeds', async () => {
    const user = userEvent.setup();
    actions.markSent.mockResolvedValueOnce(undefined);
    refetch.mockResolvedValueOnce(undefined);
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Enviar' }));
    await user.click(screen.getByRole('button', { name: 'Enviar orden' }));

    expect(actions.markSent).toHaveBeenCalledWith(
      'order-1',
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}T00:00:00\.000Z$/),
    );
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('reports a direct status mutation failure without refetching', async () => {
    const user = userEvent.setup();
    order.status = 'DRAFT';
    actions.requestOrder.mockRejectedValueOnce(new Error('internal detail'));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Solicitar' }));

    expect(
      await screen.findByText('No se pudo actualizar el estado de la orden.'),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Solicitar' })).toBeEnabled();
    expect(actions.requestOrder).toHaveBeenCalledTimes(1);
    expect(refetch).not.toHaveBeenCalled();
  });
});
