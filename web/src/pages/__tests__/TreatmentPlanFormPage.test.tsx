import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const create = vi.fn();

vi.mock('@/hooks/useTreatmentPlans', () => ({
  useTreatmentPlans: () => ({ create }),
}));

import TreatmentPlanFormPage from '@/pages/TreatmentPlanFormPage';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/patients/patient-1/treatment-plans/new']}>
      <Routes>
        <Route
          path="/patients/:patientId/treatment-plans/new"
          element={<TreatmentPlanFormPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('TreatmentPlanFormPage accessibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('associates labels and the title validation message', async () => {
    const user = userEvent.setup();
    renderPage();

    const title = screen.getByLabelText('Título *');
    expect(screen.getByLabelText('Descripción')).toHaveAttribute('id', 'plan-description');
    expect(screen.getByLabelText('Descuento (MXN)')).toHaveAttribute('id', 'plan-discount');

    await user.click(screen.getByRole('button', { name: 'Crear plan' }));

    expect(title).toHaveAttribute('aria-invalid', 'true');
    expect(title).toHaveAttribute('aria-describedby', 'plan-title-error');
    expect(document.querySelector('#plan-title-error')).not.toBeNull();
  });
});
