import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing/react';
import { MemoryRouter } from 'react-router-dom';
import { gql } from '@apollo/client';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const STAFF_QUERY = gql`
  query Staff($status: String, $role: String, $search: String) {
    staff(status: $status, role: $role, search: $search) {
      id userId userName userEmail role specialty status isActive createdAt updatedAt
    }
  }
`;

import StaffManagementPage from '../../pages/StaffManagementPage';

const emptyStaffMock = {
  request: {
    query: STAFF_QUERY,
    variables: { status: undefined, role: undefined, search: undefined },
  },
  result: {
    data: { staff: [] },
  },
};

const staffDataMock = {
  request: {
    query: STAFF_QUERY,
    variables: { status: undefined, role: undefined, search: undefined },
  },
  result: {
    data: {
      staff: [
        {
          id: 's1',
          userId: 'u1',
          userName: 'Marcus Chen',
          userEmail: 'marcus@dc.com',
          role: 'SENIOR_DENTIST',
          specialty: 'ORTHODONTIST',
          status: 'ACTIVE',
          isActive: true,
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    },
  },
};

const loadingMock = {
  request: {
    query: STAFF_QUERY,
    variables: { status: undefined, role: undefined, search: undefined },
  },
  delay: 100,
  result: {
    data: { staff: [] },
  },
};

const errorMock = {
  request: {
    query: STAFF_QUERY,
    variables: { status: undefined, role: undefined, search: undefined },
  },
  error: new Error('Failed to fetch'),
};

describe('StaffManagementPage', () => {
  beforeEach(() => {
    seedTestSession({
      permissions: [
        'staff.read',
        'staff.create',
        'staff.update',
        'staff.deactivate',
      ],
    });
  });

  afterEach(() => {
    clearTestSession();
  });

  it('shows loading state', () => {
    render(
      <MockedProvider mocks={[loadingMock]}>
        <MemoryRouter>
          <StaffManagementPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(screen.getByText('Personal')).toBeDefined();
    expect(document.querySelector('[data-slot="skeleton"]')).toBeDefined();
  });

  it('shows error message on failure', async () => {
    render(
      <MockedProvider mocks={[errorMock]}>
        <MemoryRouter>
          <StaffManagementPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('No se pudo cargar el personal.')).toBeDefined();
  });

  it('shows empty state when no staff', async () => {
    render(
      <MockedProvider mocks={[emptyStaffMock]}>
        <MemoryRouter>
          <StaffManagementPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('No se encontró personal.')).toBeDefined();
  });

  it('renders staff list', async () => {
    render(
      <MockedProvider mocks={[staffDataMock]}>
        <MemoryRouter>
          <StaffManagementPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('Marcus Chen')).toBeDefined();
    expect(screen.getByText('Personal')).toBeDefined();
  });

  it('shows Add Member button', async () => {
    render(
      <MockedProvider mocks={[emptyStaffMock]}>
        <MemoryRouter>
          <StaffManagementPage />
        </MemoryRouter>
      </MockedProvider>,
    );

    expect(await screen.findByText('No se encontró personal.')).toBeDefined();
    expect(screen.getByText('Agregar miembro')).toBeDefined();
  });
});
