import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';

export const STAFF_QUERY = gql`
  query Staff($status: String, $role: String, $search: String) {
    staff(status: $status, role: $role, search: $search) {
      id userId userName userEmail role specialty status isActive createdAt updatedAt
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

export const UPDATE_STAFF_MUTATION = gql`
  mutation UpdateStaffMember($id: String!, $input: UpdateStaffInput!) {
    updateStaffMember(id: $id, input: $input) {
      id userId userName userEmail role specialty status isActive
    }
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

  const [createMutation] = useMutation(CREATE_STAFF_MUTATION);
  const [updateMutation] = useMutation(UPDATE_STAFF_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_STAFF_MUTATION);

  const r = () => refetch();

  return {
    staff: data?.staff ?? [],
    loading,
    error: error?.message ?? null,
    create: (input: { userId: string; role: string; specialty?: string }) =>
      createMutation({ variables: { input } }).then(r),
    update: (
      id: string,
      input: { role?: string; specialty?: string; status?: string },
    ) => updateMutation({ variables: { id, input } }).then(r),
    deactivate: (id: string) =>
      deactivateMutation({ variables: { id } }).then(r),
    refetch: r,
  };
}
