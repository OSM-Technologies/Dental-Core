import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { ToothData } from '../useClinicalRecord';

interface OdontogramPayload {
  id: string;
  teeth: ToothData[];
}

const ODONTOGRAM_QUERY = gql`
  query Odontogram($clinicalRecordId: String!) {
    odontogramByPatient(clinicalRecordId: $clinicalRecordId) {
      id teeth { id toothNumber condition notes isCurrent createdById createdAt }
    }
  }
`;

const UPDATE_TOOTH = gql`mutation UpdateTooth($clinicalRecordId: String!, $input: UpdateToothInput!) {
  updateToothRecord(clinicalRecordId: $clinicalRecordId, input: $input) {
    id toothNumber condition notes
  }
}`;

interface OdontogramQueryData { odontogramByPatient: OdontogramPayload }

export function useOdontogram(clinicalRecordId?: string) {
  const query = useQuery<OdontogramQueryData>(ODONTOGRAM_QUERY, {
    variables: { clinicalRecordId: clinicalRecordId || '' },
    skip: !clinicalRecordId,
  });

  const [updateTooth] = useMutation(UPDATE_TOOTH);

  return {
    teeth: query.data?.odontogramByPatient?.teeth ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    updateTooth: (rid: string, input: { toothNumber: number; condition: string; notes?: string }) =>
      updateTooth({ variables: { clinicalRecordId: rid, input } }).then(() => { notifySuccess('Odontograma actualizado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo actualizar el odontograma.'); }),
    refetch: () => query.refetch(),
  };
}
