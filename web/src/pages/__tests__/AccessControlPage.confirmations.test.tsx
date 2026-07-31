import { gql } from '@apollo/client';
import { MockedProvider } from '@apollo/client/testing/react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AccessControlPage from '@/pages/AccessControlPage';
import { clearTestSession, seedTestSession } from '@/test-utils/auth';

const ACCESS_QUERY = gql`
  query AccessControl {
    roles {
      id
      code
      name
      description
      isSystem
      isActive
      permissions {
        id
        code
        name
        module
        action
        isActive
      }
    }
    permissions {
      id
      code
      name
      module
      action
      isActive
    }
    accessUsers {
      id
      email
      firstName
      lastName
      status
      roles
    }
  }
`;

const EFFECTIVE_QUERY = gql`
  query EffectivePermissions($userId: String!) {
    effectivePermissions(userId: $userId) {
      userId
      email
      isActive
      roles
      permissions
      directPermissions {
        code
        allowed
      }
    }
  }
`;

const REMOVE_ROLE_FROM_USER = gql`
  mutation RemoveRoleFromUser($input: UserRoleInput!) {
    removeRoleFromUser(input: $input) {
      userId
      roles
      permissions
    }
  }
`;

const REMOVE_PERMISSION_FROM_ROLE = gql`
  mutation RemovePermissionFromRole($input: RolePermissionInput!) {
    removePermissionFromRole(input: $input) {
      id
      code
    }
  }
`;

const permission = {
  id: 'permission-1',
  code: 'patient.update',
  name: 'Editar pacientes',
  module: 'patients',
  action: 'update',
  isActive: true,
};

const accessData = {
  roles: [{
    id: 'role-1',
    code: 'DENTIST',
    name: 'Odontólogo',
    description: 'Atención clínica',
    isSystem: true,
    isActive: true,
    permissions: [permission],
  }],
  permissions: [permission],
  accessUsers: [{
    id: 'user-1',
    email: 'dentist@example.com',
    firstName: 'Ana',
    lastName: 'López',
    status: 'ACTIVE',
    roles: ['DENTIST'],
  }],
};

const effectiveData = {
  userId: 'user-1',
  email: 'dentist@example.com',
  isActive: true,
  roles: ['DENTIST'],
  permissions: ['patient.update'],
  directPermissions: [],
};

function queryMocks() {
  return [
    {
      request: { query: ACCESS_QUERY },
      result: { data: accessData },
      maxUsageCount: Number.POSITIVE_INFINITY,
    },
    {
      request: {
        query: EFFECTIVE_QUERY,
        variables: { userId: 'user-1' },
      },
      result: { data: { effectivePermissions: effectiveData } },
      maxUsageCount: Number.POSITIVE_INFINITY,
    },
  ];
}

describe('AccessControlPage destructive confirmations', () => {
  beforeEach(() => {
    clearTestSession();
    seedTestSession({
      permissions: [
        'role.read',
        'permission.read',
        'user.read',
        'role.create',
        'role.update',
        'permission.assign',
        'role.assign',
        'user.update',
      ],
    });
  });

  it('confirms before removing a role and gives the icon button an accessible name', async () => {
    const user = userEvent.setup();
    const mutationResult = vi.fn(() => ({
      data: {
        removeRoleFromUser: {
          userId: 'user-1',
          roles: [],
          permissions: [],
        },
      },
    }));

    render(
      <MockedProvider
        mocks={[
          ...queryMocks(),
          {
            request: {
              query: REMOVE_ROLE_FROM_USER,
              variables: {
                input: { userId: 'user-1', roleCode: 'DENTIST' },
              },
            },
            result: mutationResult,
          },
        ]}
      >
        <AccessControlPage />
      </MockedProvider>,
    );

    const removeButton = await screen.findByRole('button', {
      name: 'Quitar rol DENTIST',
    });
    await user.click(removeButton);

    expect(mutationResult).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Quitar rol' }));
    await waitFor(() => expect(mutationResult).toHaveBeenCalledTimes(1));
  });

  it('confirms before removing a permission from a role', async () => {
    const user = userEvent.setup();
    const mutationResult = vi.fn(() => ({
      data: {
        removePermissionFromRole: {
          id: 'role-1',
          code: 'DENTIST',
        },
      },
    }));

    render(
      <MockedProvider
        mocks={[
          ...queryMocks(),
          {
            request: {
              query: REMOVE_PERMISSION_FROM_ROLE,
              variables: {
                input: {
                  roleCode: 'DENTIST',
                  permissionCode: 'patient.update',
                },
              },
            },
            result: mutationResult,
          },
        ]}
      >
        <AccessControlPage />
      </MockedProvider>,
    );

    const checkbox = await screen.findByRole('checkbox', {
      name: /Editar pacientes/,
    });
    await user.click(checkbox);

    expect(mutationResult).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Quitar permiso' }));
    await waitFor(() => expect(mutationResult).toHaveBeenCalledTimes(1));
  });

  it('renders access data without mutation controls for a read-only user', async () => {
    clearTestSession();
    seedTestSession({
      permissions: ['role.read', 'permission.read', 'user.read'],
    });

    render(
      <MockedProvider mocks={queryMocks()}>
        <AccessControlPage />
      </MockedProvider>,
    );

    expect(await screen.findByText('Control de accesos')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Crear' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Asignar' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();
    expect(screen.getByRole('checkbox', { name: /Editar pacientes/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Quitar rol DENTIST' })).toBeNull();
  });
});
