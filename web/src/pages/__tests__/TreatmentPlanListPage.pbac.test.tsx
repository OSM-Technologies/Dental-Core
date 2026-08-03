import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

vi.mock('@/hooks/useTreatmentPlans', () => ({
  useTreatmentPlans: () => ({
    plans: [{
      id: 'plan-1',
      title: 'Plan inicial',
      status: 'PROPOSED',
      finalTotal: 1500,
      items: [],
      totalCompletedSessions: 0,
      totalPlannedSessions: 2,
      progressPercentage: 0,
    }],
    loading: false,
    error: null,
  }),
}));

import TreatmentPlanListPage from '@/pages/TreatmentPlanListPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/patients/patient-1/treatment-plans']}>
      <Routes>
        <Route
          path="/patients/:patientId/treatment-plans"
          element={<TreatmentPlanListPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('TreatmentPlanListPage PBAC', () => {
  afterEach(() => {
    clearTestSession();
  });

  it('shows create and financial data with their exact permissions', () => {
    seedTestSession({
      permissions: [
        'treatment_plan.read',
        'treatment_plan.create',
        'treatment_plan.financial.read',
      ],
    });

    renderPage();

    expect(screen.getByRole('link', { name: 'Nuevo plan' })).toBeVisible();
    expect(screen.getByText('Total: $1500.00 MXN')).toBeVisible();
  });

  it('hides create and financial data from a read-only user', () => {
    seedTestSession({ permissions: ['treatment_plan.read'] });

    renderPage();

    expect(screen.queryByRole('link', { name: 'Nuevo plan' })).toBeNull();
    expect(screen.queryByText(/Total:/)).toBeNull();
    expect(screen.getByText('Plan inicial')).toBeVisible();
  });
});
