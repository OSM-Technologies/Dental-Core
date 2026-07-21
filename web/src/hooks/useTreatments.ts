import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';

// ─── Types ───
export type Treatment = {
  id: string;
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TreatmentInput = {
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
  const { data, loading, error, refetch } = useQuery<{ treatments: Treatment[] }>(TREATMENTS_QUERY);
  const [createMutation, { loading: creating }] = useMutation(CREATE_MUTATION);
  const [updateMutation, { loading: updating }] = useMutation(UPDATE_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_MUTATION);

  const treatments: Treatment[] = data?.treatments || [];

  const search = (query: string) => {
    refetch({ search: query || undefined }).catch(() => {});
  };

  const create = (input: TreatmentInput) => {
    createMutation({ variables: { input } })
      .then(() => refetch())
      .catch(() => {});
  };

  const update = (id: string, input: Partial<TreatmentInput>) => {
    updateMutation({ variables: { id, input } })
      .then(() => refetch())
      .catch(() => {});
  };

  const deactivate = (id: string) => {
    deactivateMutation({ variables: { id } })
      .then(() => refetch())
      .catch(() => {});
  };

  return { treatments, loading: loading || creating || updating, error: error?.message || null, search, create, update, deactivate };
}
