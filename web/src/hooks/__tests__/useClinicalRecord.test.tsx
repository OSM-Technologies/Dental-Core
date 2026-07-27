import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

const mockSummary = vi.fn();
const mockHistory = vi.fn();
const mockAllergies = vi.fn();
const mockMedications = vi.fn();
const mockOdontogram = vi.fn();
const mockDiagnoses = vi.fn();
const mockNotes = vi.fn();
const mockTimeline = vi.fn();

vi.mock('../clinical-record/useClinicalSummary', () => ({
  useClinicalSummary: (patientId: string) => mockSummary(patientId),
}));
vi.mock('../clinical-record/useMedicalHistory', () => ({
  useMedicalHistory: (id?: string) => mockHistory(id),
}));
vi.mock('../clinical-record/useAllergies', () => ({
  useAllergies: (id?: string) => mockAllergies(id),
}));
vi.mock('../clinical-record/useMedications', () => ({
  useMedications: (id?: string) => mockMedications(id),
}));
vi.mock('../clinical-record/useOdontogram', () => ({
  useOdontogram: (id?: string) => mockOdontogram(id),
}));
vi.mock('../clinical-record/useDiagnoses', () => ({
  useDiagnoses: (id?: string) => mockDiagnoses(id),
}));
vi.mock('../clinical-record/useClinicalNotes', () => ({
  useClinicalNotes: (id?: string) => mockNotes(id),
}));
vi.mock('../clinical-record/useTimeline', () => ({
  useTimeline: (patientId: string) => mockTimeline(patientId),
}));

function defaultSubHook() {
  return { items: [], loading: false, error: null, refetch: vi.fn() };
}

function defaultToothHook() {
  return { teeth: [], loading: false, error: null, refetch: vi.fn() };
}

function defaultTimelineHook() {
  return { events: [], loading: false, error: null, refetch: vi.fn() };
}

describe('useClinicalRecord', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary.mockReturnValue({
      summary: null,
      record: null,
      loading: false,
      error: null,
      create: vi.fn(),
      refetch: vi.fn(),
    });
    mockHistory.mockReturnValue(defaultSubHook());
    mockAllergies.mockReturnValue(defaultSubHook());
    mockMedications.mockReturnValue(defaultSubHook());
    mockOdontogram.mockReturnValue(defaultToothHook());
    mockDiagnoses.mockReturnValue(defaultSubHook());
    mockNotes.mockReturnValue(defaultSubHook());
    mockTimeline.mockReturnValue(defaultTimelineHook());
  });

  it('returns null summary and record when data is empty', async () => {
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.summary).toBeNull();
    expect(result.current.record).toBeNull();
  });

  it('returns patient summary data', async () => {
    mockSummary.mockReturnValue({
      summary: { patientId: 'p1', patientName: 'Elena', age: 30, gender: 'Female' },
      record: null,
      loading: false,
      error: null,
      create: vi.fn(),
      refetch: vi.fn(),
    });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.summary?.patientName).toBe('Elena');
    expect(result.current.summary?.age).toBe(30);
  });

  it('returns clinical record data', async () => {
    mockSummary.mockReturnValue({
      summary: null,
      record: { id: 'cr1', patientId: 'p1', status: 'ACTIVE' },
      loading: false,
      error: null,
      create: vi.fn(),
      refetch: vi.fn(),
    });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.record?.id).toBe('cr1');
    expect(result.current.record?.status).toBe('ACTIVE');
  });

  it('returns empty arrays for lists when no data', async () => {
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.historyItems).toEqual([]);
    expect(result.current.allergyItems).toEqual([]);
    expect(result.current.medicationItems).toEqual([]);
    expect(result.current.toothData).toEqual([]);
    expect(result.current.diagnosisItems).toEqual([]);
    expect(result.current.noteItems).toEqual([]);
    expect(result.current.timelineEvents).toEqual([]);
  });

  it('exposes error from summary query', async () => {
    mockSummary.mockReturnValue({
      summary: null,
      record: null,
      loading: false,
      error: 'Network error',
      create: vi.fn(),
      refetch: vi.fn(),
    });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.error).toBe('Network error');
  });

  it('exposes individual loading states', async () => {
    mockHistory.mockReturnValue({ items: [], loading: true, error: null, refetch: vi.fn() });
    mockAllergies.mockReturnValue({ items: [], loading: false, error: 'Allergy error', refetch: vi.fn() });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.historyLoading).toBe(true);
    expect(result.current.allergiesError).toBe('Allergy error');
  });

  it('passes clinicalRecordId to dependent hooks', async () => {
    mockSummary.mockReturnValue({
      summary: { patientId: 'p1', patientName: 'Elena' },
      record: { id: 'cr99', patientId: 'p1', status: 'ACTIVE' },
      loading: false,
      error: null,
      create: vi.fn(),
      refetch: vi.fn(),
    });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.clinicalRecordId).toBe('cr99');
    expect(mockHistory).toHaveBeenCalledWith('cr99');
  });
});
