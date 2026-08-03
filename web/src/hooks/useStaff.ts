import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import { hasPermission } from '@/lib/auth';

export const STAFF_QUERY = gql`
  query Staff($status: String, $role: String, $search: String) {
    staff(status: $status, role: $role, search: $search) {
      id userId userName userEmail role specialty status isActive createdAt updatedAt
    }
  }
`;

export const ROLES_QUERY = gql`
  query StaffRoles {
    roles {
      id
      code
      name
      isActive
    }
  }
`;

export const CREATE_STAFF_MUTATION = gql`
  mutation CreateStaffMember($input: CreateStaffInput!) {
    createStaffMember(input: $input) {
      id userId userName userEmail role specialty status isActive
    }
  }
`;

export const CREATE_STAFF_USER_MUTATION = gql`
  mutation CreateStaffUser($input: CreateStaffUserInput!) {
    createStaffUser(input: $input) {
      staff {
        id userId userName userEmail role specialty status isActive
      }
      temporaryPassword
    }
  }
`;

export const UPDATE_STAFF_MUTATION = gql`
  mutation UpdateStaffMember($id: String!, $input: UpdateStaffInput!) {
    updateStaffMember(id: $id, input: $input) {
      id userId userName userEmail role specialty status isActive
    }
  }
`;

export const UPDATE_STAFF_PASSWORD_MUTATION = gql`
  mutation UpdateStaffPassword($input: UpdateStaffPasswordInput!) {
    updateStaffPassword(input: $input)
  }
`;

export const DEACTIVATE_STAFF_MUTATION = gql`
  mutation RemoveStaffMember($id: String!) {
    removeStaffMember(id: $id)
  }
`;

export interface StaffMember {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: string;
  specialty?: string | null;
  status: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffRole {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

export interface CreateStaffUserResult {
  staff: StaffMember;
  temporaryPassword?: string;
}

export interface StaffFilter {
  status?: string;
  role?: string;
  search?: string;
}

export function useStaff(filter?: StaffFilter) {
  const { data, loading, error, refetch } = useQuery<{ staff: StaffMember[] }>(
    STAFF_QUERY,
    {
      variables: {
        status: filter?.status,
        role: filter?.role,
        search: filter?.search || undefined,
      },
    },
  );

  const { data: rolesData } = useQuery<{ roles: StaffRole[] }>(ROLES_QUERY, {
    skip: !hasPermission('role.read'),
  });

  const [createMutation] = useMutation(CREATE_STAFF_MUTATION);
  const [createUserMutation] = useMutation<{ createStaffUser: CreateStaffUserResult }>(CREATE_STAFF_USER_MUTATION);
  const [updateMutation] = useMutation(UPDATE_STAFF_MUTATION);
  const [updatePasswordMutation] = useMutation(UPDATE_STAFF_PASSWORD_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_STAFF_MUTATION);

  const r = () => refetch();

  return {
    staff: data?.staff ?? [],
    loading,
    error: error?.message ?? null,
    roles: rolesData?.roles ?? [],
    create: (input: { userId: string; role: string; specialty?: string }) =>
      createMutation({ variables: { input } }).then(() => { notifySuccess('Miembro del personal creado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo crear el miembro del personal.'); }),
    createUser: (
      input: {
        firstName: string;
        lastName: string;
        email: string;
        roleCode: string;
        specialty?: string;
        password?: string;
      },
    ) =>
      createUserMutation({ variables: { input } }).then((result) => {
        notifySuccess('Usuario creado');
        r();
        return result;
      }).catch((e) => { throw notifyMutationError(e, 'No se pudo crear el usuario.'); }),
    update: (
      id: string,
      input: { role?: string; specialty?: string; status?: string },
    ) => updateMutation({ variables: { id, input } }).then(() => { notifySuccess('Miembro del personal actualizado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar el miembro del personal.'); }),
    updatePassword: (userId: string, newPassword: string) =>
      updatePasswordMutation({ variables: { input: { userId, newPassword } } }).then(() => { notifySuccess('Contraseña actualizada'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar la contraseña.'); }),
    deactivate: (id: string) =>
      deactivateMutation({ variables: { id } }).then(() => { notifySuccess('Miembro del personal desactivado'); r(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo desactivar el miembro del personal.'); }),
    refetch: r,
  };
}
