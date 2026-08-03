import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

vi.mock('@/hooks/useClinicalRecord', () => ({
  useClinicalRecord: vi.fn(),
}));

vi.mock('@/components/clinical-records/Odontogram', () => ({
  default: ({ onSelect }: { onSelect: (toothNumber: number) => void }) => (
    <button type="button" data-testid="odontogram" onClick={() => onSelect(16)}>
      Seleccionar diente 16
    </button>
  ),
  CONDITION_LABELS: { HEALTHY: 'Healthy', CARIES: 'Caries' },
}));

const mockData: any = {
  summary: {
    patientId: 'p1', patientName: 'Elena Rodriguez', age: 35,
    gender: 'Female', phone: '+525551234567', email: 'elena@test.com',
    emergencyContact: 'Carlos (+525559876543)',
    allergies: ['Penicillin'], medications: ['Ibuprofen'], conditions: ['Diabetes'],
    lastVisit: '2026-07-23T10:00:00Z', nextAppointment: '2026-08-05T09:00:00Z',
    recordStatus: 'ACTIVE', lastUpdated: '2026-07-28T08:00:00Z',
  },
  record: { id: 'cr1', patientId: 'p1', status: 'ACTIVE' },
  historyItems: [{ id: 'h1', clinicalRecordId: 'cr1', condition: 'Diabetes', isActive: true, createdById: 'u1', createdAt: '2026-01-01', updatedAt: '2026-01-01' }],
  allergyItems: [{ id: 'a1', clinicalRecordId: 'cr1', allergen: 'Penicillin', severity: 'SEVERE', isActive: true, createdById: 'u1', createdAt: '2026-01-01', updatedAt: '2026-01-01' }],
  medicationItems: [{ id: 'm1', clinicalRecordId: 'cr1', name: 'Ibuprofen', dosage: '400mg', isActive: true, createdById: 'u1', createdAt: '2026-01-01', updatedAt: '2026-01-01' }],
  toothData: [],
  diagnosisItems: [],
  noteItems: [],
  timelineEvents: [],
  loading: false,
  error: null,
  refetch: vi.fn(),
  create: vi.fn(),
  addHistoryItem: vi.fn(),
  addAllergyItem: vi.fn(),
  addMedicationItem: vi.fn(),
  endMedicationItem: vi.fn(),
  addDiagnosis: vi.fn(),
  addNote: vi.fn(),
  finalizeNoteItem: vi.fn(),
  archiveHistoryItem: vi.fn(),
  archiveAllergyItem: vi.fn(),
  archiveMedicationItem: vi.fn(),
  archiveDiagnosisItem: vi.fn(),
  archiveNoteItem: vi.fn(),
  updateToothRecord: vi.fn(),
};
const ALL_CLINICAL_PERMISSIONS = [
  'clinical_record.read',
  'clinical_record.create',
  'medical_history.create',
  'medical_history.archive',
  'patient_allergy.create',
  'patient_allergy.archive',
  'patient_medication.create',
  'patient_medication.end',
  'patient_medication.archive',
  'odontogram.update',
  'diagnosis.create',
  'diagnosis.archive',
  'clinical_note.create',
  'clinical_note.finalize',
  'clinical_note.archive',
  'laboratory_order.read',
];

import ClinicalRecordPage from '@/pages/ClinicalRecordPage';

describe('ClinicalRecordPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    seedTestSession({ permissions: ALL_CLINICAL_PERMISSIONS });
    mockData.create.mockResolvedValue(undefined);
    mockData.addHistoryItem.mockResolvedValue(undefined);
    mockData.archiveHistoryItem.mockResolvedValue(undefined);
    mockData.updateToothRecord.mockResolvedValue(undefined);
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue(mockData);
  });

  afterEach(() => {
    clearTestSession();
  });

  it('renders patient name and age', () => {
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Elena Rodriguez')).toBeDefined();
    expect(screen.getByText('35 años')).toBeDefined();
  });

  it('shows allergies', () => {
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Penicillin')).toBeDefined();
  });

  it('renders clinical date metadata entirely in es-MX', async () => {
    const user = userEvent.setup();
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue({
      ...mockData,
      historyItems: [{
        ...mockData.historyItems[0],
        diagnosedAt: '2025-02-03T12:00:00.000Z',
      }],
      medicationItems: [{
        ...mockData.medicationItems[0],
        startedAt: '2025-03-04T12:00:00.000Z',
        endedAt: '2025-04-05T12:00:00.000Z',
      }],
      noteItems: [{
        id: 'n1',
        noteType: 'PROGRESS',
        status: 'AMENDED',
        generalNote: 'Evolución favorable',
        amendedAt: '2025-05-06T12:00:00.000Z',
        amendmentReason: 'Corrección de captura',
      }],
    });

    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: /Antecedentes médicos/ }));
    await user.click(screen.getByRole('button', { name: /Medicamentos/ }));
    await user.click(screen.getByRole('button', { name: /Notas clínicas/ }));

    expect(screen.getByText(/Diagnosticado el:/)).toBeVisible();
    expect(screen.getByText(/Desde/)).toHaveTextContent(/Hasta/);
    expect(screen.getByText(/Modificada:/)).toHaveTextContent('Corrección de captura');
    expect(screen.queryByText(/Diagnosed:|Since|Until|Amended:/)).toBeNull();
  });

  it('renders navigation actions as accessible links without nested buttons', () => {
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const backLink = screen.getByRole('link', { name: 'Volver a pacientes' });
    const labOrdersLink = screen.getByRole('link', { name: 'Órdenes lab' });

    expect(backLink.tagName).toBe('A');
    expect(backLink.querySelector('button')).toBeNull();
    expect(labOrdersLink.tagName).toBe('A');
    expect(labOrdersLink.querySelector('button')).toBeNull();
  });

  it('has no detectable accessibility violations in the populated record', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('toggles clinical notes with Enter and Space', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const notesToggle = screen.getByRole('button', { name: /Notas clínicas/ });
    notesToggle.focus();
    expect(notesToggle).toHaveAttribute('aria-expanded', 'false');

    await user.keyboard('{Enter}');
    expect(notesToggle).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard(' ');
    expect(notesToggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows loading skeleton when loading', async () => {
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue({ ...mockData, loading: true, summary: null, record: null });

    const { container } = render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(container.querySelector('.animate-pulse')).toBeDefined();
  });

  it('creates a missing clinical record for an authorized user', async () => {
    const user = userEvent.setup();
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue({
      ...mockData,
      record: null,
      historyItems: [],
      allergyItems: [],
      medicationItems: [],
    });

    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Expediente clínico no creado')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Crear expediente clínico' }));

    expect(mockData.create).toHaveBeenCalledTimes(1);
    expect(mockData.create).toHaveBeenCalledWith({ patientId: 'p1' });
  });

  it('keeps the missing-record state visible when creation fails', async () => {
    const user = userEvent.setup();
    mockData.create.mockRejectedValueOnce(new Error('internal details'));
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue({ ...mockData, record: null });

    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Crear expediente clínico' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo crear el expediente clínico.',
    );
    expect(screen.getByText('Expediente clínico no creado')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Crear expediente clínico' })).toBeEnabled();
  });

  it('does not offer record creation without create permission', async () => {
    clearTestSession();
    seedTestSession({ permissions: ['clinical_record.read'] });
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue({ ...mockData, record: null });

    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByRole('button', { name: 'Crear expediente clínico' })).toBeNull();
    expect(screen.getByText('No tienes permiso para crear este expediente.')).toBeDefined();
  });

  it('hides clinical mutations and laboratory navigation from a read-only user', async () => {
    clearTestSession();
    seedTestSession({ permissions: ['clinical_record.read'] });

    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByRole('link', { name: 'Órdenes lab' })).toBeNull();
    expect(screen.queryAllByRole('button', { name: 'Agregar' })).toHaveLength(0);

    await userEvent.click(screen.getByText('Antecedentes médicos'));
    await userEvent.click(screen.getByText('Medicamentos'));

    expect(screen.queryByRole('button', { name: 'Archivar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Finalizar' })).toBeNull();
  });

  it('confirms before archiving a medical history item', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByText('Antecedentes médicos'));
    await user.click(screen.getByRole('button', { name: 'Archivar' }));

    expect(mockData.archiveHistoryItem).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Archivar' }));
    expect(mockData.archiveHistoryItem).toHaveBeenCalledWith('h1');
  });

  it('keeps the tooth editor open when saving fails', async () => {
    const user = userEvent.setup();
    mockData.updateToothRecord.mockRejectedValueOnce(new Error('internal details'));
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Seleccionar diente 16' }));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('No se pudo guardar el diente.')).toBeDefined();
    expect(screen.getByText('Diente #16')).toBeDefined();
  });

  it('associates inline clinical history labels with their controls', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getAllByRole('button', { name: 'Agregar' })[0]);

    expect(screen.getByLabelText('Condición *')).toHaveAttribute('id', 'clinical-history-condition');
    expect(screen.getByLabelText('Descripción')).toHaveAttribute('id', 'clinical-history-description');
    expect(screen.getByLabelText('Fecha de diagnóstico')).toHaveAttribute('id', 'clinical-history-diagnosed-at');
  });

  it('limits clinical event dates to today', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getAllByRole('button', { name: 'Agregar' })[0]);

    await user.click(screen.getByLabelText('Fecha de diagnóstico'));

    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const futureCell = Array.from(document.querySelectorAll('[role="gridcell"]')).find(
      (cell) => cell.textContent?.trim() === String(tomorrow.getDate()) && !cell.closest('[class*="outside"]'),
    );
    if (futureCell) {
      expect(futureCell.querySelector('button')).toBeDisabled();
    }
  });

  it('keeps an inline clinical form open and reports a save failure', async () => {
    const user = userEvent.setup();
    mockData.addHistoryItem.mockRejectedValueOnce(new Error('internal detail'));
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getAllByRole('button', { name: 'Agregar' })[0]);
    await user.type(screen.getByLabelText('Condición *'), 'Hipertensión');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByText('No se pudo guardar la información clínica.'),
    ).toBeVisible();
    expect(screen.getByLabelText('Condición *')).toHaveValue('Hipertensión');
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled();
  });

  it('associates tooth editor labels with their controls', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Seleccionar diente 16' }));

    expect(screen.getByLabelText('Condición')).toHaveAttribute('id', 'clinical-tooth-condition');
    expect(screen.getByLabelText('Notas')).toHaveAttribute('id', 'clinical-tooth-notes');
  });
});
