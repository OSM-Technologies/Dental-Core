import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('@apollo/client', async () => {
  const actual = await vi.importActual('@apollo/client');
  return { ...actual, gql: actual.gql };
});
vi.mock('@apollo/client/react', () => ({
  useQuery: vi.fn(),
  useMutation: vi.fn(),
}));

import { useQuery, useMutation } from '@apollo/client/react';

const mockQuery = useQuery as any;
const mockMutation = useMutation as any;

function mockQueryReturn(data: any) {
  mockQuery.mockReturnValue({ data, loading: false, error: undefined, refetch: vi.fn() });
}

function mockMutationReturn() {
  const mutate = vi.fn(() => Promise.resolve({ data: {} }));
  mockMutation.mockReturnValue([mutate, { loading: false }]);
}

describe('useClinicalRecord', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMutationReturn();
  });

  it('returns null summary and record when data is empty', async () => {
    mockQueryReturn({});
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.summary).toBeNull();
    expect(result.current.record).toBeNull();
  });

  it('returns patient summary data', async () => {
    mockQueryReturn({
      patientClinicalSummary: { patientId: 'p1', patientName: 'Elena', age: 30, gender: 'Female' },
      clinicalRecordByPatientId: null,
    });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.summary?.patientName).toBe('Elena');
    expect(result.current.summary?.age).toBe(30);
  });

  it('returns clinical record data', async () => {
    mockQueryReturn({
      patientClinicalSummary: null,
      clinicalRecordByPatientId: { id: 'cr1', patientId: 'p1', status: 'ACTIVE' },
    });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.record?.id).toBe('cr1');
    expect(result.current.record?.status).toBe('ACTIVE');
  });

  it('returns empty arrays for lists when no data', async () => {
    mockQueryReturn({});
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
    mockQuery.mockReturnValue({ data: null, loading: false, error: { message: 'Network error' }, refetch: vi.fn() });
    const { useClinicalRecord } = await import('../useClinicalRecord');
    const { result } = renderHook(() => useClinicalRecord('p1'));
    expect(result.current.error).toBe('Network error');
  });
});
