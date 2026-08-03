import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  clearTestSession,
  seedTestSession,
} from '@/test-utils/auth';

const actions = {
  addItem: vi.fn(),
  archiveItem: vi.fn(),
  approve: vi.fn(),
  start: vi.fn(),
  complete: vi.fn(),
  cancel: vi.fn(),
  completeSession: vi.fn(),
  createSessions: vi.fn(),
  createPayment: vi.fn(),
};

const useTreatmentPlanMock = vi.fn();
const ALL_PLAN_PERMISSIONS = [
  'treatment_plan.read',
  'treatment_plan.financial.read',
  'treatment_plan.payment.create',
  'treatment_plan.approve',
  'treatment_plan.start',
  'treatment_plan.complete',
  'treatment_plan.cancel',
  'treatment_plan_item.create',
  'treatment_plan_item.archive',
  'treatment_plan_session.create',
  'treatment_plan_session.complete',
  'laboratory_order.read',
];

vi.mock('@/hooks/useTreatmentPlans', () => ({
  useTreatmentPlan: (...args: unknown[]) => useTreatmentPlanMock(...args),
}));

vi.mock('@/hooks/useTreatmentOptions', () => ({
  useTreatmentOptions: vi.fn(() => ({
    treatments: [
      {
        id: 'treatment-1',
        name: 'Brackets',
        price: 250,
        estimatedDuration: 60,
      },
    ],
    loading: false,
    error: null,
  })),
}));

import TreatmentPlanDetailPage from '@/pages/TreatmentPlanDetailPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/patients/patient-1/treatment-plans/plan-1']}>
      <Routes>
        <Route
          path="/patients/:patientId/treatment-plans/:planId"
          element={<TreatmentPlanDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('TreatmentPlanDetailPage PBAC rendering', () => {
  const defaultPlan = {
    id: 'plan-1',
    patientId: 'patient-1',
    clinicalRecordId: 'record-1',
    title: 'Ortodoncia',
    description: 'Plan activo',
    status: 'PROPOSED' as const,
    discountAmount: 50,
    estimatedTotal: 250,
    finalTotal: 200,
    paidAmount: 0,
    balance: 200,
    progressPercentage: 0,
    totalPlannedSessions: 1,
    totalCompletedSessions: 0,
    proposedAt: '2026-07-25T00:00:00.000Z',
    createdById: 'user-1',
    createdAt: '2026-07-25T00:00:00.000Z',
    updatedAt: '2026-07-25T00:00:00.000Z',
    items: [
      {
        id: 'item-1',
        treatmentPlanId: 'plan-1',
        treatmentId: 'treatment-1',
        treatmentName: 'Brackets',
        quantity: 1,
        unitPrice: 250,
        subtotal: 250,
        estimatedDurationMinutes: 60,
        plannedSessions: 1,
        completedSessions: 0,
        treatmentSnapshot: {},
        displayOrder: 1,
        createdById: 'user-1',
        createdAt: '2026-07-25T00:00:00.000Z',
      },
    ],
    sessions: [] as Array<Record<string, unknown>>,
  };

  beforeEach(() => {
    clearTestSession();
    vi.clearAllMocks();
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: defaultPlan,
      loading: false,
      error: null,
      ...actions,
    }));
  });

  it('hides financial values without treatment_plan.financial.read', () => {
    seedTestSession({ permissions: ['treatment_plan.read'] });

    renderPage();

    expect(screen.queryByText('Resumen financiero')).toBeNull();
    expect(screen.queryByText(/\$250\.00\s*MXN/)).toBeNull();
    expect(screen.queryByText(/\$200\.00\s*MXN/)).toBeNull();
  });

  it('shows financial values with treatment_plan.financial.read', () => {
    seedTestSession({
      permissions: ['treatment_plan.read', 'treatment_plan.financial.read'],
    });

    renderPage();

    expect(screen.getByText('Resumen financiero')).toBeDefined();
    expect(screen.getAllByText(/\$250\.00\s*MXN/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$200\.00\s*MXN/).length).toBeGreaterThan(0);
  });

  it('confirms before archiving a treatment', async () => {
    const user = userEvent.setup();
    seedTestSession({ permissions: ALL_PLAN_PERMISSIONS });
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Archivar Brackets' }));

    expect(actions.archiveItem).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Archivar tratamiento' }));
    expect(actions.archiveItem).toHaveBeenCalledWith('item-1');
  });

  it('keeps the cancellation dialog open when the mutation fails', async () => {
    const user = userEvent.setup();
    actions.cancel.mockRejectedValueOnce(new Error('internal details'));
    seedTestSession({ permissions: ALL_PLAN_PERMISSIONS });
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.type(screen.getByLabelText('Motivo de cancelación'), 'Cambio de plan');
    await user.click(screen.getByRole('button', { name: 'Cancelar plan' }));

    expect(await screen.findByText('No se pudo cancelar el plan.')).toBeDefined();
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('hides plan mutations and laboratory navigation from a read-only user', () => {
    seedTestSession({ permissions: ['treatment_plan.read'] });

    renderPage();

    expect(screen.queryByRole('button', { name: 'Aprobar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Agregar' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Archivar/ })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Órdenes de laboratorio' })).toBeNull();
  });
});

describe('TreatmentPlanDetailPage behavior', () => {
  beforeEach(() => {
    clearTestSession();
    vi.clearAllMocks();
    seedTestSession({ permissions: ALL_PLAN_PERMISSIONS });
  });

  it('renders plan info and status badge', () => {
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: {
        id: 'plan-1',
        patientId: 'patient-1',
        title: 'Ortodoncia',
        description: 'Plan activo',
        status: 'IN_PROGRESS',
        discountAmount: 50,
        estimatedTotal: 250,
        finalTotal: 200,
        paidAmount: 0,
        balance: 200,
        progressPercentage: 50,
        totalPlannedSessions: 4,
        totalCompletedSessions: 2,
        items: [],
        sessions: [],
      },
      loading: false,
      error: null,
      ...actions,
    }));

    renderPage();

    expect(screen.getByText('Ortodoncia')).toBeDefined();
    expect(screen.getByText('En progreso')).toBeDefined();
    expect(screen.getByText('Progreso')).toBeDefined();
    expect(screen.getByText('50%')).toBeDefined();
    expect(screen.getByText('2/4 sesiones')).toBeDefined();
  });

  it('renders items list', () => {
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: {
        id: 'plan-1',
        patientId: 'patient-1',
        title: 'Ortodoncia',
        description: null,
        status: 'APPROVED',
        discountAmount: null,
        estimatedTotal: 500,
        finalTotal: 500,
        paidAmount: 0,
        balance: 500,
        progressPercentage: 0,
        totalPlannedSessions: 2,
        totalCompletedSessions: 0,
        items: [
          {
            id: 'item-1',
            treatmentPlanId: 'plan-1',
            treatmentId: 'treatment-1',
            treatmentName: 'Brackets',
            quantity: 1,
            unitPrice: 250,
            subtotal: 250,
            estimatedDurationMinutes: 60,
            plannedSessions: 1,
            completedSessions: 0,
            treatmentSnapshot: {},
            displayOrder: 1,
            createdById: 'user-1',
            createdAt: '2026-07-25T00:00:00.000Z',
          },
          {
            id: 'item-2',
            treatmentPlanId: 'plan-1',
            treatmentId: 'treatment-2',
            treatmentName: 'Limpieza',
            quantity: 1,
            unitPrice: 250,
            subtotal: 250,
            estimatedDurationMinutes: 30,
            plannedSessions: 1,
            completedSessions: 0,
            treatmentSnapshot: {},
            displayOrder: 2,
            createdById: 'user-1',
            createdAt: '2026-07-25T00:00:00.000Z',
          },
        ],
        sessions: [],
      },
      loading: false,
      error: null,
      ...actions,
    }));

    renderPage();

    expect(screen.getByText('Tratamientos (2)')).toBeDefined();
    expect(screen.getByText('Brackets')).toBeDefined();
    expect(screen.getByText('Limpieza')).toBeDefined();
  });

  it('labels every treatment item input', async () => {
    const user = userEvent.setup();
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: {
        id: 'plan-1',
        patientId: 'patient-1',
        title: 'Ortodoncia',
        status: 'PROPOSED',
        progressPercentage: 0,
        totalPlannedSessions: 0,
        totalCompletedSessions: 0,
        items: [],
        sessions: [],
      },
      loading: false,
      error: null,
      ...actions,
    }));
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.getByLabelText('Tratamiento')).toHaveAttribute('id', 'plan-item-treatment');
    expect(screen.getByLabelText('Cantidad')).toHaveAttribute('id', 'plan-item-quantity');
    expect(screen.getByLabelText('Precio unitario')).toHaveAttribute('id', 'plan-item-price');
    expect(screen.getByLabelText('Sesiones')).toHaveAttribute('id', 'plan-item-sessions');
  });

  it('renders sessions list', () => {
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: {
        id: 'plan-1',
        patientId: 'patient-1',
        title: 'Ortodoncia',
        description: null,
        status: 'IN_PROGRESS',
        discountAmount: null,
        estimatedTotal: 500,
        finalTotal: 500,
        paidAmount: 0,
        balance: 500,
        progressPercentage: 25,
        totalPlannedSessions: 4,
        totalCompletedSessions: 1,
        items: [],
        sessions: [
          {
            id: 's-1',
            treatmentPlanId: 'plan-1',
            treatmentPlanItemId: null,
            appointmentId: null,
            sessionNumber: 1,
            scheduledAt: null,
            completedAt: '2026-07-25T10:00:00.000Z',
            status: 'COMPLETED',
            notes: null,
            performedById: null,
          },
          {
            id: 's-2',
            treatmentPlanId: 'plan-1',
            treatmentPlanItemId: null,
            appointmentId: null,
            sessionNumber: 2,
            scheduledAt: null,
            completedAt: null,
            status: 'SCHEDULED',
            notes: null,
            performedById: null,
          },
        ],
      },
      loading: false,
      error: null,
      ...actions,
    }));

    renderPage();

    expect(screen.getByText('Sesiones')).toBeDefined();
    expect(screen.getByText('#1')).toBeDefined();
    expect(screen.getByText('#2')).toBeDefined();
  });

  it('registers an append-only payment from the financial summary', async () => {
    const user = userEvent.setup();
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: {
        id: 'plan-1',
        patientId: 'patient-1',
        title: 'Ortodoncia',
        status: 'APPROVED',
        discountAmount: 0,
        estimatedTotal: 500,
        finalTotal: 500,
        paidAmount: 100,
        balance: 400,
        progressPercentage: 0,
        totalPlannedSessions: 0,
        totalCompletedSessions: 0,
        items: [],
        sessions: [],
      },
      payments: [
        {
          id: 'payment-1',
          treatmentPlanId: 'plan-1',
          amount: 100,
          method: 'CARD',
          paidAt: '2026-08-03T12:00:00.000Z',
          createdById: 'user-1',
          createdAt: '2026-08-03T12:00:00.000Z',
        },
      ],
      paymentsLoading: false,
      loading: false,
      error: null,
      ...actions,
    }));
    renderPage();

    expect(screen.getByText('Tarjeta')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Registrar pago' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Monto'), '150');
    await user.selectOptions(
      within(dialog).getByLabelText('Método de pago'),
      'TRANSFER',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Registrar pago' }),
    );

    expect(actions.createPayment).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 150, method: 'TRANSFER' }),
    );
  });

  it('renders loading skeleton', () => {
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: null,
      loading: true,
      error: null,
      ...actions,
    }));

    const { container } = renderPage();

    expect(container.querySelector('.animate-pulse')).toBeDefined();
  });

  it('renders error state', () => {
    useTreatmentPlanMock.mockImplementation(() => ({
      plan: null,
      loading: false,
      error: 'Failed to load plan',
      ...actions,
    }));

    renderPage();

    expect(screen.getByText('No se pudo cargar el plan de tratamiento.')).toBeDefined();
  });
});
