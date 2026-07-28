import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const patientsMock = vi.hoisted(() => ({
  create: vi.fn().mockResolvedValue(undefined),
  update: vi.fn().mockResolvedValue(undefined),
  deactivate: vi.fn().mockResolvedValue(undefined),
  reactivate: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/hooks/usePatients', () => ({
  usePatients: vi.fn(() => ({
    patients: [],
    total: 0,
    loading: false,
    error: null,
    loadMore: vi.fn(),
    create: patientsMock.create,
    update: patientsMock.update,
    deactivate: patientsMock.deactivate,
    reactivate: patientsMock.reactivate,
  })),
}));

import PatientDirectoryPage from '@/pages/PatientDirectoryPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <PatientDirectoryPage />
    </MemoryRouter>,
  );
}

async function openNewPatientDialog() {
  const user = userEvent.setup();
  renderPage();
  await user.click(screen.getByRole('button', { name: /new patient/i }));
  return document.querySelector('[data-slot="dialog-content"]') as HTMLElement;
}

function fillRequiredPatientFields(dialog: HTMLElement, phone = '+525551234567', emergencyPhone = '+525559876543') {
  const fields = within(dialog).getAllByRole('textbox') as HTMLInputElement[];

  fireEvent.change(fields[0], { target: { value: 'Elena' } });
  fireEvent.change(fields[1], { target: { value: 'Rodriguez' } });
  fireEvent.change(fields[3], { target: { value: phone } });

  const dateTrigger = within(dialog).getByText('Select birth date');
  fireEvent.click(dateTrigger);
  const dayBtn = document.querySelector('[role="gridcell"] button:not(:disabled)') as HTMLButtonElement;
  if (dayBtn) fireEvent.click(dayBtn);

  fireEvent.change(fields[6], { target: { value: 'Carlos' } });
  fireEvent.change(fields[7], { target: { value: emergencyPhone } });
}

describe('PatientDirectoryPage patient form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('omits empty optional fields before creating a patient', async () => {
    const user = userEvent.setup();
    const dialog = await openNewPatientDialog();
    fillRequiredPatientFields(dialog);

    await user.click(within(dialog).getByRole('button', { name: /add patient/i }));

    expect(patientsMock.create).toHaveBeenCalledWith({
      firstName: 'Elena',
      lastName: 'Rodriguez',
      phone: '+525551234567',
      dateOfBirth: expect.any(String),
      emergencyContactName: 'Carlos',
      emergencyContactPhone: '+525559876543',
    });
    expect(patientsMock.create.mock.calls[0][0]).not.toHaveProperty('email');
    expect(patientsMock.create.mock.calls[0][0]).not.toHaveProperty('gender');
    expect(patientsMock.create.mock.calls[0][0]).not.toHaveProperty('address');
    expect(patientsMock.create.mock.calls[0][0]).not.toHaveProperty('allergies');
    expect(patientsMock.create.mock.calls[0][0]).not.toHaveProperty('emergencyContactRelationship');
  });

  it('allows local phone numbers without international prefix', async () => {
    const user = userEvent.setup();
    const dialog = await openNewPatientDialog();
    fillRequiredPatientFields(dialog, '5551234567', '5598765432');

    await user.click(within(dialog).getByRole('button', { name: /add patient/i }));

    expect(patientsMock.create).toHaveBeenCalledWith(expect.objectContaining({
      phone: '5551234567',
      emergencyContactPhone: '5598765432',
    }));
  });

  it('keeps the dialog open and shows GraphQL creation errors', async () => {
    patientsMock.create.mockRejectedValueOnce(new Error('Bad Request Exception'));
    const user = userEvent.setup();
    const dialog = await openNewPatientDialog();
    fillRequiredPatientFields(dialog);

    await user.click(within(dialog).getByRole('button', { name: /add patient/i }));

    expect(await screen.findByText('Bad Request Exception')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add patient/i })).toBeInTheDocument();
  });
});
