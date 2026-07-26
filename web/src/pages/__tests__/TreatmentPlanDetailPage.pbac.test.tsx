import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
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
};

vi.mock('@/hooks/useTreatmentPlans', () => ({
  useTreatmentPlan: vi.fn(() => ({
    plan: {
      id: 'plan-1',
      patientId: 'patient-1',
      clinicalRecordId: 'record-1',
      title: 'Ortodoncia',
      description: 'Plan activo',
      status: 'PROPOSED',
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
      sessions: [],
    },
    loading: false,
    error: null,
    ...actions,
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
  beforeEach(() => {
    clearTestSession();
    vi.clearAllMocks();
  });

  it('hides financial values without treatment_plan.financial.read', () => {
    seedTestSession({ permissions: ['treatment_plan.read'] });

    renderPage();

    expect(screen.queryByText('Financial Summary')).toBeNull();
    expect(screen.queryByText('$250.00')).toBeNull();
    expect(screen.queryByText('$200.00 MXN')).toBeNull();
  });

  it('shows financial values with treatment_plan.financial.read', () => {
    seedTestSession({
      permissions: ['treatment_plan.read', 'treatment_plan.financial.read'],
    });

    renderPage();

    expect(screen.getByText('Financial Summary')).toBeDefined();
    expect(screen.getAllByText('$250.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$200.00 MXN').length).toBeGreaterThan(0);
  });
});
