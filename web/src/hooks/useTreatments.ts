import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { getGraphQLErrorMessage } from '@/lib/mutationErrors';
import { useState } from 'react';

// ─── Types ───
export type Treatment = {
  id: string;
  name: string;
  description: string;
  price: number;
  estimatedDuration: number;
  isActive: boolean;
  usageCount: number;
  confirmedRevenue: number;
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
      id name description price estimatedDuration isActive usageCount confirmedRevenue createdAt updatedAt
    }
  }
`;

const CREATE_MUTATION = gql`
  mutation CreateTreatment($input: CreateTreatmentInput!) {
    createTreatment(input: $input) {
      id name description price estimatedDuration isActive usageCount confirmedRevenue createdAt updatedAt
    }
  }
`;

const UPDATE_MUTATION = gql`
  mutation UpdateTreatment($id: String!, $input: UpdateTreatmentInput!) {
    updateTreatment(id: $id, input: $input) {
      id name description price estimatedDuration isActive usageCount confirmedRevenue createdAt updatedAt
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

const REACTIVATE_MUTATION = gql`
  mutation ReactivateTreatment($id: String!) {
    reactivateTreatment(id: $id) {
      id isActive
    }
  }
`;

// ─── Hook ───
export function useTreatments() {
  const { data, loading, error, refetch } = useQuery<{ treatments: Treatment[] }>(
    TREATMENTS_QUERY,
    { fetchPolicy: 'cache-and-network' },
  );
  const [createMutation, { loading: creating }] = useMutation(CREATE_MUTATION);
  const [updateMutation, { loading: updating }] = useMutation(UPDATE_MUTATION);
  const [deactivateMutation] = useMutation(DEACTIVATE_MUTATION);
  const [reactivateMutation] = useMutation(REACTIVATE_MUTATION);
  const [actionError, setActionError] = useState<string | null>(null);

  const treatments: Treatment[] = data?.treatments || [];

  const handleError = (operation: string, err: unknown) => {
    const message = getGraphQLErrorMessage(
      err,
      `No se pudo completar la operación de tratamiento (${operation}).`,
    );
    console.error(`Treatment ${operation} failed:`, message);
    setActionError(message);
    setTimeout(() => setActionError(null), 5000);
  };

  const search = (query: string) => {
    refetch({ search: query || undefined }).catch((e) => handleError('search', e));
  };

  const create = (input: TreatmentInput) => {
    return createMutation({ variables: { input } })
      .then(() => { notifySuccess('Tratamiento creado'); refetch(); })
      .catch((e) => { handleError('create', e); throw e; });
  };

  const update = (id: string, input: Partial<TreatmentInput>) => {
    return updateMutation({ variables: { id, input } })
      .then(() => { notifySuccess('Tratamiento actualizado'); refetch(); })
      .catch((e) => { handleError('update', e); throw e; });
  };

  const deactivate = (id: string) => {
    return deactivateMutation({ variables: { id } })
      .then(() => { notifySuccess('Tratamiento eliminado'); refetch(); })
      .catch((e) => { handleError('deactivate', e); throw e; });
  };

  const reactivate = (id: string) => {
    return reactivateMutation({ variables: { id } })
      .then(() => { notifySuccess('Tratamiento reactivado'); refetch(); })
      .catch((e) => { handleError('reactivate', e); throw e; });
  };

  return { treatments, loading, saving: creating || updating, error: error?.message || actionError || null, search, create, update, deactivate, reactivate };
}
