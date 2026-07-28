import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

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
    lastVisit: '2026-07-15T10:00:00Z', nextAppointment: '2026-07-22T09:00:00Z',
    recordStatus: 'ACTIVE', lastUpdated: '2026-07-20T08:00:00Z',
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
  archiveHistoryItem: vi.fn(),
  archiveAllergyItem: vi.fn(),
  archiveMedicationItem: vi.fn(),
  archiveDiagnosisItem: vi.fn(),
  archiveNoteItem: vi.fn(),
  updateToothRecord: vi.fn(),
};

import ClinicalRecordPage from '@/pages/ClinicalRecordPage';

describe('ClinicalRecordPage', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    mockData.archiveHistoryItem.mockResolvedValue(undefined);
    mockData.updateToothRecord.mockResolvedValue(undefined);
    const { useClinicalRecord } = await import('@/hooks/useClinicalRecord');
    (useClinicalRecord as any).mockReturnValue(mockData);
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
    expect(screen.getByText('35 years')).toBeDefined();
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

  it('confirms before archiving a medical history item', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/patients/p1/records']}>
        <Routes>
          <Route path="/patients/:patientId/records" element={<ClinicalRecordPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByText('Medical History'));
    await user.click(screen.getByRole('button', { name: 'Archive' }));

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
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('No se pudo guardar el diente.')).toBeDefined();
    expect(screen.getByText('Tooth #16')).toBeDefined();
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

    await user.click(screen.getAllByRole('button', { name: 'Add' })[0]);

    expect(screen.getByLabelText('Condition *')).toHaveAttribute('id', 'clinical-history-condition');
    expect(screen.getByLabelText('Description')).toHaveAttribute('id', 'clinical-history-description');
    expect(screen.getByLabelText('Diagnosed at')).toHaveAttribute('id', 'clinical-history-diagnosed-at');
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

    expect(screen.getByLabelText('Condition')).toHaveAttribute('id', 'clinical-tooth-condition');
    expect(screen.getByLabelText('Notes')).toHaveAttribute('id', 'clinical-tooth-notes');
  });
});
