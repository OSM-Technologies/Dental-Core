import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

// ─── Types ───
export interface Treatment {
  id: string;
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentInput {
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
}

// ─── GraphQL ───
const TREATMENTS_QUERY = gql`
  query Treatments($search: String) {
    treatments(search: $search) {
      id name description price estimatedDuration isActive createdAt updatedAt
    }
  }
`;

const CREATE_MUTATION = gql`
  mutation CreateTreatment($input: CreateTreatmentInput!) {
    createTreatment(input: $input) {
      id name description price estimatedDuration isActive createdAt updatedAt
    }
  }
`;

const UPDATE_MUTATION = gql`
  mutation UpdateTreatment($id: String!, $input: UpdateTreatmentInput!) {
    updateTreatment(id: $id, input: $input) {
      id name description price estimatedDuration isActive createdAt updatedAt
    }
  }
`;

const DEACTIVATE_MUTATION = gql`
  mutation DeactivateTreatment($id: String!) {
    deactivateTreatment(id: $id) {
      id isActive
    }
  }
`;

// ─── Hook ───
export function useTreatments() {
  const { data, loading, error, refetch } = useQuery<any>(TREATMENTS_QUERY);
  const [createMutation] = useMutation(CREATE_MUTATION);
  const [updateMutation] = useMutation(UPDATE_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_MUTATION);

  const treatments: Treatment[] = data?.treatments || [];

  const search = (query: string) => {
    refetch({ search: query || undefined });
  };

  const create = (input: TreatmentInput) => {
    createMutation({ variables: { input } }).then(() => refetch());
  };

  const update = (id: string, input: Partial<TreatmentInput>) => {
    updateMutation({ variables: { id, input } }).then(() => refetch());
  };

  const deactivate = (id: string) => {
    deactivateMutation({ variables: { id } }).then(() => refetch());
  };

  return { treatments, loading, error: error?.message || null, search, create, update, deactivate };
}
