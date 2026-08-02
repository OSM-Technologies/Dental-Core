import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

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
    clearTestSession();
    seedTestSession({
      permissions: [
        'patient.read',
        'patient.create',
        'patient.update',
        'patient.deactivate',
        'patient.reactivate',
        'clinical_record.read',
        'treatment_plan.read',
        'laboratory_order.read',
      ],
    });
    patientsMock.patients = [];
    patientsMock.deactivate.mockResolvedValue(undefined);
  });

  afterEach(() => {
    clearTestSession();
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

  it('does not allow a future date of birth from the calendar', async () => {
    const user = userEvent.setup();
    const dialog = await openNewPatientDialog();

    await user.click(within(dialog).getByLabelText('Date of Birth *'));
    await user.click(screen.getByRole('button', { name: /next month/i }));

    const dayButtons = within(screen.getByRole('grid')).getAllByRole('button');
    expect(dayButtons).not.toHaveLength(0);
    expect(dayButtons.every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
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

  it('matches the compact staff action button size', () => {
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

    expect(screen.getByRole('link', { name: 'Lab' })).toHaveClass('h-6', 'px-2.5', 'text-xs');
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveClass('h-6', 'px-2.5', 'text-xs');
    expect(screen.getByRole('button', { name: 'Deact' })).toHaveClass('h-6', 'px-2.5', 'text-xs');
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

  it('hides patient mutations and protected links from a read-only user', () => {
    clearTestSession();
    seedTestSession({ permissions: ['patient.read'] });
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

    expect(screen.queryByRole('button', { name: /new patient/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Deact' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Expediente' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Planes' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Lab' })).toBeNull();
  });

  it('prefills the edit form with the selected patient data', async () => {
    const user = userEvent.setup();
    patientsMock.patients = [{
      id: 'patient-1',
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.com',
      phone: '5551234567',
      dateOfBirth: '1990-01-01',
      gender: 'Female',
      address: 'Av. Reforma 123',
      allergies: 'Penicilina',
      emergencyContactName: 'Luis',
      emergencyContactPhone: '5559876543',
      emergencyContactRelationship: 'Esposo',
      isActive: true,
    }];
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Edit' }));

    const dialog = document.querySelector('[data-slot="dialog-content"]') as HTMLElement;
    expect(within(dialog).getByLabelText('First Name *')).toHaveValue('Ana');
    expect(within(dialog).getByLabelText('Last Name *')).toHaveValue('Pérez');
    expect(within(dialog).getByLabelText('Email')).toHaveValue('ana@example.com');
    expect(within(dialog).getAllByLabelText('Phone *')[0]).toHaveValue('5551234567');
    expect(within(dialog).getByLabelText('Address')).toHaveValue('Av. Reforma 123');
    expect(within(dialog).getByLabelText('Allergies')).toHaveValue('Penicilina');
    expect(within(dialog).getByLabelText('Name *')).toHaveValue('Luis');
    expect(within(dialog).getAllByLabelText('Phone *')[1]).toHaveValue('5559876543');
    expect(within(dialog).getByLabelText('Relationship')).toHaveValue('Esposo');
  });

  it('resets the form when switching from one patient to another', async () => {
    const user = userEvent.setup();
    patientsMock.patients = [
      {
        id: 'patient-1',
        firstName: 'Ana',
        lastName: 'Pérez',
        phone: '5551234567',
        dateOfBirth: '1990-01-01',
        emergencyContactName: 'Luis',
        emergencyContactPhone: '5559876543',
        isActive: true,
      },
      {
        id: 'patient-2',
        firstName: 'Bruno',
        lastName: 'López',
        phone: '5552223344',
        dateOfBirth: '1985-05-20',
        emergencyContactName: 'María',
        emergencyContactPhone: '5558889900',
        isActive: true,
      },
    ];
    renderPage();

    await user.click(screen.getAllByRole('button', { name: 'Edit' })[0]);
    const dialog = document.querySelector('[data-slot="dialog-content"]') as HTMLElement;
    expect(within(dialog).getByLabelText('First Name *')).toHaveValue('Ana');

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getAllByRole('button', { name: 'Edit' })[1]);
    const dialog2 = document.querySelector('[data-slot="dialog-content"]') as HTMLElement;
    expect(within(dialog2).getByLabelText('First Name *')).toHaveValue('Bruno');
  });
});
