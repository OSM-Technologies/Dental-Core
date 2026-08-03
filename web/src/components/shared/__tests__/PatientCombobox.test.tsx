import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const patientMocks = vi.hoisted(() => ({
  usePatients: vi.fn(),
  loadMore: vi.fn(),
}));

vi.mock('@/hooks/usePatients', () => ({
  usePatients: patientMocks.usePatients,
}));

import { PatientCombobox } from '@/components/shared/PatientCombobox';

describe('PatientCombobox', () => {
  it('debounces remote search and selects a patient by id', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    patientMocks.usePatients.mockImplementation((search?: string) => ({
      patients: search === 'María'
        ? [{ id: 'patient-remote', firstName: 'María', lastName: 'López', email: 'maria@example.com', phone: '555-0110' }]
        : [],
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: null,
      loadMore: patientMocks.loadMore,
    }));

    render(
      <>
        <label htmlFor="patient-lookup">Paciente</label>
        <PatientCombobox id="patient-lookup" value="" onValueChange={onValueChange} />
      </>,
    );

    await user.type(screen.getByLabelText('Paciente'), 'María');

    await waitFor(() => {
      expect(patientMocks.usePatients).toHaveBeenLastCalledWith('María', true, undefined);
    });
    const option = await screen.findByRole('option', { name: /María López/i });
    await user.click(option);

    expect(onValueChange).toHaveBeenCalledWith('patient-remote');
  });

  it('exposes pagination without changing the selected id', async () => {
    const user = userEvent.setup();
    patientMocks.loadMore.mockResolvedValue(undefined);
    patientMocks.usePatients.mockReturnValue({
      patients: [{ id: 'patient-1', firstName: 'Ana', lastName: 'Pérez', email: null, phone: '555-0101' }],
      loading: false,
      loadingMore: false,
      hasMore: true,
      error: null,
      loadMore: patientMocks.loadMore,
    });

    render(
      <>
        <label htmlFor="patient-lookup">Paciente</label>
        <PatientCombobox
          id="patient-lookup"
          value="patient-1"
          selectedLabel="Ana Pérez"
          onValueChange={vi.fn()}
        />
      </>,
    );

    await user.click(screen.getByLabelText('Paciente'));
    await user.click(await screen.findByRole('button', { name: 'Cargar más resultados' }));

    expect(patientMocks.loadMore).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Paciente')).toHaveValue('Ana Pérez');
  });

  it('clears the selected id when the user replaces the selected label', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    patientMocks.usePatients.mockReturnValue({
      patients: [
        {
          id: 'patient-1',
          firstName: 'Ana',
          lastName: 'Pérez',
          email: null,
          phone: '555-0101',
        },
      ],
      loading: false,
      loadingMore: false,
      hasMore: false,
      error: null,
      loadMore: patientMocks.loadMore,
    });

    render(
      <>
        <label htmlFor="patient-lookup">Paciente</label>
        <PatientCombobox
          id="patient-lookup"
          value="patient-1"
          selectedLabel="Ana Pérez"
          onValueChange={onValueChange}
        />
      </>,
    );

    const input = screen.getByLabelText('Paciente');
    await user.clear(input);
    await user.type(input, 'Luis');

    expect(onValueChange).toHaveBeenCalledWith('');
  });
});
