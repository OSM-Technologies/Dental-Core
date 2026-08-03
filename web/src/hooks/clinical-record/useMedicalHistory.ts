import { gql } from '@apollo/client';
import { useQuery, useMutation } from '@apollo/client/react';
import { notifySuccess } from '@/lib/toast';
import { notifyMutationError } from '@/lib/mutationErrors';
import type { MedicalHistoryItem } from '../useClinicalRecord';

const HISTORY_QUERY = gql`
  query MedicalHistory($clinicalRecordId: String!) {
    medicalHistoryByPatient(clinicalRecordId: $clinicalRecordId) {
      id clinicalRecordId condition description diagnosedAt isActive createdById archivedAt createdAt updatedAt
    }
  }
`;

const ADD_HISTORY = gql`mutation AddHistory($input: MedicalHistoryInput!) {
  addMedicalHistoryEntry(input: $input) { id condition isActive }
}`;
const ARCHIVE_HISTORY = gql`mutation ArchiveHistory($id: String!) {
  archiveMedicalHistoryEntry(id: $id) { id isActive }
}`;

interface HistoryQueryData { medicalHistoryByPatient: MedicalHistoryItem[] }

export function useMedicalHistory(clinicalRecordId?: string) {
  const query = useQuery<HistoryQueryData>(HISTORY_QUERY, {
    variables: { clinicalRecordId: clinicalRecordId || '' },
    skip: !clinicalRecordId,
  });

  const [addHistory] = useMutation(ADD_HISTORY);
  const [archiveHistory] = useMutation(ARCHIVE_HISTORY);

  return {
    items: query.data?.medicalHistoryByPatient ?? [],
    loading: query.loading,
    error: query.error?.message ?? null,
    add: (input: { clinicalRecordId: string; condition: string; description?: string; diagnosedAt?: string }) =>
      addHistory({ variables: { input } }).then(() => { notifySuccess('Antecedente registrado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo registrar el antecedente.'); }),
    archive: (id: string) => archiveHistory({ variables: { id } }).then(() => { notifySuccess('Antecedente archivado'); query.refetch(); }).catch((e) => { throw notifyMutationError(e, 'No se pudo archivar el antecedente.'); }),
    refetch: () => query.refetch(),
  };
}
