import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

const patientsMock = vi.hoisted(() => ({
  patients: [] as Array<Record<string, unknown>>,
  create: vi.fn().mockResolvedValue(undefined),
  update: vi.fn().mockResolvedValue(undefined),
  deactivate: vi.fn().mockResolvedValue(undefined),
  reactivate: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/hooks/usePatients', () => ({
  usePatients: vi.fn(() => ({
    patients: patientsMock.patients,
    total: patientsMock.patients.length,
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
    patientsMock.patients = [];
    patientsMock.deactivate.mockResolvedValue(undefined);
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

  it('associates labels and validation errors with patient controls', async () => {
    const user = userEvent.setup();
    const dialog = await openNewPatientDialog();

    const firstName = within(dialog).getByLabelText('First Name *');
    const lastName = within(dialog).getByLabelText('Last Name *');
    const birthDate = within(dialog).getByLabelText('Date of Birth *');
    const gender = within(dialog).getByLabelText('Gender');
    const emergencyName = within(dialog).getByLabelText('Name *');

    expect(firstName.id).toBe('patient-first-name');
    expect(lastName.id).toBe('patient-last-name');
    expect(birthDate.id).toBe('patient-date-of-birth');
    expect(gender.id).toBe('patient-gender');
    expect(emergencyName.id).toBe('patient-emergency-name');

    await user.click(within(dialog).getByRole('button', { name: /add patient/i }));

    expect(firstName).toHaveAttribute('aria-invalid', 'true');
    expect(firstName).toHaveAttribute('aria-describedby', 'patient-first-name-error');
    expect(within(dialog).getByText('Required', { selector: '#patient-first-name-error' })).toBeDefined();
    expect(birthDate).toHaveAttribute('aria-invalid', 'true');
    expect(birthDate).toHaveAttribute('aria-describedby', 'patient-date-of-birth-error');
  });

  it('keeps the dialog open and hides internal creation errors', async () => {
    patientsMock.create.mockRejectedValueOnce(new Error('Bad Request Exception'));
    const user = userEvent.setup();
    const dialog = await openNewPatientDialog();
    fillRequiredPatientFields(dialog);

    await user.click(within(dialog).getByRole('button', { name: /add patient/i }));

    expect(await screen.findByText('No se pudo guardar el paciente.')).toBeInTheDocument();
    expect(screen.queryByText('Bad Request Exception')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add patient/i })).toBeInTheDocument();
  });

  it('requires confirmation before deactivating a patient', async () => {
    const user = userEvent.setup();
    patientsMock.patients = [{
      id: 'patient-1',
      firstName: 'Ana',
      lastName: 'Pérez',
      phone: '5551234567',
      dateOfBirth: '1990-01-01',
      emergencyContactName: 'Luis',
      emergencyContactPhone: '5559876543',
      isActive: true,
    }];
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Deact' }));

    expect(screen.getByRole('heading', { name: 'Deactivate Patient' })).toBeVisible();
    expect(patientsMock.deactivate).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Deactivate' }));

    expect(patientsMock.deactivate).toHaveBeenCalledWith('patient-1');
  });
});
