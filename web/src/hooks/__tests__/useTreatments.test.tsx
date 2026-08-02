import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing/react';
import { gql } from '@apollo/client';
import type { Treatment } from '../useTreatments';
import { useTreatments } from '../useTreatments';

const TREATMENTS_QUERY = gql`
  query Treatments($search: String) {
    treatments(search: $search) {
      id name description price estimatedDuration isActive usageCount confirmedRevenue createdAt updatedAt
    }
  }
`;

const mockTreatments: Treatment[] = [
  {
    id: '1',
    name: 'Prophylaxis Cleaning',
    description: 'Routine cleaning',
    price: 120,
    estimatedDuration: 45,
    isActive: true,
    usageCount: 5,
    confirmedRevenue: 360,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
  },
  {
    id: '2',
    name: 'Teeth Whitening',
    description: 'Cosmetic whitening',
    price: 250,
    estimatedDuration: 60,
    isActive: true,
    usageCount: 2,
    confirmedRevenue: 500,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
  },
];

const successMock = {
  request: { query: TREATMENTS_QUERY },
  result: {
    data: { treatments: mockTreatments },
  },
};

const emptyMock = {
  request: { query: TREATMENTS_QUERY },
  result: {
    data: { treatments: [] },
  },
};

const errorMock = {
  request: { query: TREATMENTS_QUERY },
  error: new Error('Network error'),
};

describe('useTreatments hook', () => {
  it('returns treatments data on success', async () => {
    const { result } = renderHook(() => useTreatments(), {
      wrapper: ({ children }) => (
        <MockedProvider mocks={[successMock]}>
          {children}
        </MockedProvider>
      ),
    });

    await vi.waitFor(() => {
      expect(result.current.treatments).toHaveLength(2);
    });

    expect(result.current.treatments[0].name).toBe('Prophylaxis Cleaning');
    expect(result.current.treatments[1].price).toBe(250);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('returns empty array when no treatments exist', async () => {
    const { result } = renderHook(() => useTreatments(), {
      wrapper: ({ children }) => (
        <MockedProvider mocks={[emptyMock]}>
          {children}
        </MockedProvider>
      ),
    });

    await vi.waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.treatments).toHaveLength(0);
    expect(result.current.error).toBeNull();
  });

  it('returns error on network failure', async () => {
    const { result } = renderHook(() => useTreatments(), {
      wrapper: ({ children }) => (
        <MockedProvider mocks={[errorMock]}>
          {children}
        </MockedProvider>
      ),
    });

    await vi.waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeTruthy();
    expect(result.current.treatments).toHaveLength(0);
  });

  it('search calls refetch', async () => {
    const searchMock = {
      request: { query: TREATMENTS_QUERY, variables: { search: 'cleaning' } },
      result: {
        data: { treatments: [mockTreatments[0]] },
      },
    };

    const { result } = renderHook(() => useTreatments(), {
      wrapper: ({ children }) => (
        <MockedProvider mocks={[successMock, searchMock]}>
          {children}
        </MockedProvider>
      ),
    });

    await vi.waitFor(() => {
      expect(result.current.treatments).toHaveLength(2);
    });

    result.current.search('cleaning');

    await vi.waitFor(() => {
      expect(result.current.treatments).toHaveLength(1);
    });

    expect(result.current.treatments[0].name).toBe('Prophylaxis Cleaning');
  });
});
