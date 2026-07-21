import { gql } from '@apollo/client';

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

export const REMOVE_STAFF_MUTATION = gql`
  mutation RemoveStaffMember($id: String!) {
    removeStaffMember(id: $id)
  }
`;
