import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing/react';
import { MemoryRouter } from 'react-router-dom';
import { gql } from '@apollo/client';

const TREATMENTS_QUERY = gql`
  query Treatments($search: String) {
    treatments(search: $search) {
      id name description price estimatedDuration isActive createdAt updatedAt
    }
  }
`;

import TreatmentCatalogPage from '../../pages/TreatmentCatalogPage';

const emptyMock = {
  request: { query: TREATMENTS_QUERY },
  result: { data: { treatments: [] } },
};

const dataMock = {
  request: { query: TREATMENTS_QUERY },
  result: {
    data: {
      treatments: [
        {
          id: '1',
          name: 'Prophylaxis Cleaning',
          description: 'Routine cleaning',
          price: 120,
          estimatedDuration: 45,
          isActive: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
        {
          id: '2',
          name: 'Teeth Whitening',
          description: 'Cosmetic whitening',
          price: 250,
          estimatedDuration: 60,
          isActive: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    },
  },
};

const errorMock = {
  request: { query: TREATMENTS_QUERY },
  error: new Error('Failed to fetch'),
};

describe('TreatmentCatalogPage', () => {
  beforeEach(() => {
    localStorage.setItem('accessToken', 'test-token');
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('shows no treatments message when empty', async () => {
    render(
      <MockedProvider mocks={[emptyMock]}>
        <MemoryRouter>
          <TreatmentCatalogPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('No treatments found')).toBeDefined();
    expect(screen.getByText('Treatment Management')).toBeDefined();
  });

  it('renders treatment list', async () => {
    render(
      <MockedProvider mocks={[dataMock]}>
        <MemoryRouter>
          <TreatmentCatalogPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('Prophylaxis Cleaning')).toBeDefined();
    expect(screen.getByText('Teeth Whitening')).toBeDefined();
    expect(screen.getByText('$120')).toBeDefined();
    expect(screen.getByText('$250')).toBeDefined();
  });

  it('shows error state', async () => {
    render(
      <MockedProvider mocks={[errorMock]}>
        <MemoryRouter>
          <TreatmentCatalogPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('Failed to fetch')).toBeDefined();
  });

  it('has search input', async () => {
    render(
      <MockedProvider mocks={[emptyMock]}>
        <MemoryRouter>
          <TreatmentCatalogPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByPlaceholderText('Search treatments...')).toBeDefined();
  });

  it('shows Catalog and Patient View tabs', async () => {
    render(
      <MockedProvider mocks={[emptyMock]}>
        <MemoryRouter>
          <TreatmentCatalogPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('Catalog')).toBeDefined();
    expect(screen.getByText('Patient View')).toBeDefined();
  });
});
